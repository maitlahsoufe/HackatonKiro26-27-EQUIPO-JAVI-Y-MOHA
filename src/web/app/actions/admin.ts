"use server";

import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { DONATION_PURPOSES } from "@/server/constants";
import { getDb } from "@/server/db";
import {
  CertificateError,
  cancelSubscription,
  completeDonation,
  createDonation,
  failDonationById,
  issueAnnualCertificate,
  issueCertificate,
  refundDonation,
} from "@/server/donations";
import { allow } from "@/server/rateLimit";
import { endAdminSession, getAdmin, startAdminSession } from "@/server/session";
import { isValidTaxId } from "@/server/validation/taxId";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/region";
import type { FormState } from "@/server/validation/schemas";

function localeOf(formData: FormData) {
  const l = String(formData.get("locale") ?? "");
  return isLocale(l) ? l : DEFAULT_LOCALE;
}

async function requireAdmin(locale: string) {
  const admin = await getAdmin();
  if (!admin) redirect(`/${locale}/admin/login`);
  return admin;
}

// Fixed hash so that the comparison time does not reveal whether the user exists.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

export async function adminLogin(_prev: FormState, formData: FormData): Promise<FormState> {
  const locale = localeOf(formData);
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!allow(`login:${ip}`, 5, 15 * 60 * 1000)) return { error: "rate" };

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const user = getDb().prepare("SELECT email, password_hash FROM admin_user WHERE email = ?").get(email) as
    | { email: string; password_hash: string }
    | undefined;
  const ok = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !ok) return { error: "credentials", values: { email } };
  await startAdminSession(user.email);
  redirect(`/${locale}/admin`);
}

export async function adminLogout(formData: FormData): Promise<void> {
  await endAdminSession();
  redirect(`/${localeOf(formData)}/admin/login`);
}

const entitySchema = z.object({
  name: z.string().trim().min(1).max(200),
  taxId: z.string().trim().refine(isValidTaxId),
  address: z.string().trim().min(1).max(300),
  iban: z.string().trim().min(15).max(40),
  bizumPhone: z.string().trim().max(30).optional(),
  contactEmail: z.string().trim().email(),
  contactPerson: z.string().trim().max(80).optional(),
  contactPhone: z.string().trim().max(30).optional(),
  law49: z.literal("on").optional(),
});

export async function saveEntity(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin(localeOf(formData));
  const parsed = entitySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const errors: Record<string, true> = {};
    for (const i of parsed.error.issues) errors[String(i.path[0])] = true;
    return { errors };
  }
  const e = parsed.data;
  getDb()
    .prepare(
      `INSERT INTO entity (id,name,tax_id,law49_regime,address,iban,bizum_phone,contact_email,contact_person,contact_phone)
       VALUES (1,?,?,?,?,?,?,?,?,?)
       ON CONFLICT(id) DO UPDATE SET name=excluded.name, tax_id=excluded.tax_id, law49_regime=excluded.law49_regime,
         address=excluded.address, iban=excluded.iban, bizum_phone=excluded.bizum_phone, contact_email=excluded.contact_email,
         contact_person=excluded.contact_person, contact_phone=excluded.contact_phone`,
    )
    .run(
      e.name, e.taxId.replace(/[\s.-]/g, "").toUpperCase(), e.law49 ? 1 : 0, e.address, e.iban.replace(/\s/g, ""),
      e.bizumPhone || null, e.contactEmail, e.contactPerson || null, e.contactPhone || null,
    );
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Marks a pending donation as received and issues its certificate if possible. */
export async function confirmTransfer(formData: FormData): Promise<void> {
  await requireAdmin(localeOf(formData));
  const id = Number(formData.get("donationId"));
  const db = getDb();
  const row = db.prepare("SELECT id, reference FROM donation WHERE id = ?").get(id) as
    | { id: number; reference: string }
    | undefined;
  if (row && completeDonation(db, row.reference, "manual-confirmation")) {
    try {
      issueCertificate(db, row.id);
    } catch (e) {
      if (!(e instanceof CertificateError)) throw e;
    }
  }
  revalidatePath("/", "layout");
}

export async function issueCertificateAction(formData: FormData): Promise<void> {
  await requireAdmin(localeOf(formData));
  try {
    issueCertificate(getDb(), Number(formData.get("donationId")));
  } catch (e) {
    if (!(e instanceof CertificateError)) throw e;
  }
  revalidatePath("/", "layout");
}

export async function issueAnnualAction(formData: FormData): Promise<void> {
  await requireAdmin(localeOf(formData));
  try {
    issueAnnualCertificate(getDb(), Number(formData.get("donorId")), Number(formData.get("year")));
  } catch (e) {
    if (!(e instanceof CertificateError)) throw e;
  }
  revalidatePath("/", "layout");
}

function revalidateAll() {
  revalidatePath("/", "layout");
}

/** Cancels a pending donation (abandoned payment, transfer that never arrived). */
export async function failPendingAction(formData: FormData): Promise<void> {
  await requireAdmin(localeOf(formData));
  failDonationById(getDb(), Number(formData.get("donationId")));
  revalidateAll();
}

/** Marks a completed donation as refunded. It no longer counts for certificates or the Modelo 182. */
export async function refundAction(formData: FormData): Promise<void> {
  await requireAdmin(localeOf(formData));
  refundDonation(getDb(), Number(formData.get("donationId")));
  revalidateAll();
}

/** Stops the recurring charge of a donation. Charges already made keep their tax validity. */
export async function adminCancelSubscription(formData: FormData): Promise<void> {
  await requireAdmin(localeOf(formData));
  const db = getDb();
  const row = db.prepare("SELECT public_token FROM donation WHERE id = ?").get(Number(formData.get("donationId"))) as
    | { public_token: string }
    | undefined;
  if (row) cancelSubscription(db, row.public_token);
  revalidateAll();
}

const manualSchema = z.object({
  donorId: z.coerce.number().int().positive(),
  amount: z.coerce.number().min(1).max(100000),
  method: z.enum(["TRANSFER", "BIZUM", "GOOGLE_PAY", "APPLE_PAY"]),
  purpose: z.enum(DONATION_PURPOSES),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

/** Records a donation received outside the website (bank transfer, in person). It is completed at once. */
export async function registerManualDonation(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin(localeOf(formData));
  const parsed = manualSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const errors: Record<string, true> = {};
    for (const i of parsed.error.issues) errors[String(i.path[0])] = true;
    return { errors };
  }
  const d = parsed.data;
  const when = new Date(`${d.date}T12:00:00Z`);
  if (Number.isNaN(when.getTime()) || when.getTime() > Date.now() + 24 * 3600 * 1000) return { errors: { date: true } };
  const db = getDb();
  if (!db.prepare("SELECT 1 FROM donor WHERE id = ? AND erased_at IS NULL").get(d.donorId)) return { errors: { donorId: true } };
  db.transaction(() => {
    const donation = createDonation(
      db,
      { donorId: d.donorId, amountCents: Math.round(d.amount * 100), method: d.method, recurrence: "NONE", purpose: d.purpose },
      when,
    );
    completeDonation(db, donation.reference, "manual-entry", when);
    try {
      issueCertificate(db, donation.id);
    } catch (e) {
      if (!(e instanceof CertificateError)) throw e;
    }
  })();
  revalidateAll();
  return { ok: true };
}