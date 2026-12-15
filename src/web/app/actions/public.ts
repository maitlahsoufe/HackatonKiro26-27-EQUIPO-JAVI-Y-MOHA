"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ZodType } from "zod";
import { getDb } from "@/server/db";
import {
  CertificateError,
  cancelSubscription,
  completeDonation,
  createDonation,
  failDonation,
  issueCertificate,
  recordConsent,
  upsertDonor,
} from "@/server/donations";
import { getPaymentProvider } from "@/server/payments";
import { normalizeTaxId } from "@/server/validation/taxId";
import { allow } from "@/server/rateLimit";
import { MAX_FILES, UploadError, filesOf, storeUpload, validateUpload } from "@/server/uploads";
import {
  contactSchema,
  dataRequestSchema,
  donationSchema,
  scholarshipSchema,
  teamRequestSchema,
  toFormState,
  volunteerSchema,
  workshopSchema,
  type FormState,
} from "@/server/validation/schemas";
import { isLocale, DEFAULT_LOCALE } from "@/i18n/region";

async function clientKey(scope: string): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  return `${scope}:${ip}`;
}

function localeOf(formData: FormData) {
  const l = String(formData.get("locale") ?? "");
  return isLocale(l) ? l : DEFAULT_LOCALE;
}

/** Common checks: honeypot, rate limit, schema. Returns parsed data or a FormState to show. */
async function guard<T>(
  scope: string,
  schema: ZodType<T>,
  formData: FormData,
): Promise<{ data: T } | { state: FormState }> {
  if (String(formData.get("website") ?? "") !== "") return { state: { ok: true } }; // bots: silent success
  if (!allow(await clientKey(scope), 8, 10 * 60 * 1000)) return { state: { error: "rate" } };
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { state: toFormState(parsed.error, formData) };
  return { data: parsed.data };
}

const now = () => new Date().toISOString();

/** Text fields to refill the form after an error (never the tax id, never files). */
function textValues(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [k, v] of formData.entries()) if (typeof v === "string" && k !== "taxId") values[k] = v;
  return values;
}

export async function submitDonation(_prev: FormState, formData: FormData): Promise<FormState> {
  const locale = localeOf(formData);
  const g = await guard("donation", donationSchema, formData);
  if ("state" in g) return g.state;
  const d = g.data;

  const db = getDb();
  let publicToken: string;
  let method = d.method;
  try {
    const result = db.transaction(() => {
      const person = d.kind === "PERSON";
      const donorId = upsertDonor(db, {
        kind: d.kind,
        fullName: person ? [d.givenName, d.surname1, d.surname2].filter(Boolean).join(" ") : (d.fullName as string),
        givenName: person ? d.givenName : undefined,
        surname1: person ? d.surname1 : undefined,
        surname2: person ? d.surname2 || undefined : undefined,
        provinceCode: d.province,
        postalCode: d.postalCode,
        shareData: d.shareData === "on",
        taxId: d.taxId,
        email: d.email,
        address: d.address,
        locale,
      });
      const donation = createDonation(db, {
        donorId,
        amountCents: Math.round(d.amount * 100),
        method: d.method,
        recurrence: d.recurrence,
        purpose: d.purpose,
      });
      recordConsent(db, "donor", donorId, "donation", new Date());
      if (d.shareData === "on") recordConsent(db, "donor", donorId, "share_with_foundations", new Date());
      return donation;
    })();
    publicToken = result.public_token;
    method = result.method;

    if (method !== "TRANSFER") {
      const { redirectUrl } = await getPaymentProvider().createCheckout({
        reference: result.reference,
        publicToken,
        amountCents: result.amount_cents,
        method,
        locale,
      });
      redirect(redirectUrl);
    }
  } catch (e) {
    if (e instanceof Error && e.message === "NEXT_REDIRECT") throw e;
    if (typeof e === "object" && e && "digest" in e) throw e; // Next.js redirect
    console.error("donation failed", e instanceof Error ? e.message : "unknown");
    return { error: "server" };
  }
  redirect(`/${locale}/donate/status/${publicToken}`);
}

/** Demo only: simulates the provider's payment page result. */
export async function simulatePayment(formData: FormData): Promise<void> {
  if (process.env.PAYMENT_PROVIDER && process.env.PAYMENT_PROVIDER !== "mock") return;
  const token = String(formData.get("token") ?? "");
  const outcome = String(formData.get("outcome") ?? "");
  const locale = localeOf(formData);
  const db = getDb();
  const row = db.prepare("SELECT id, reference FROM donation WHERE public_token = ?").get(token) as
    | { id: number; reference: string }
    | undefined;
  if (!row) redirect(`/${locale}`);
  if (outcome === "success") {
    if (completeDonation(db, row.reference, `mock_${row.reference}`)) {
      try {
        issueCertificate(db, row.id);
      } catch (e) {
        if (!(e instanceof CertificateError)) throw e;
      }
    }
  } else {
    failDonation(db, row.reference);
  }
  redirect(`/${locale}/donate/status/${token}`);
}

export async function submitContact(_prev: FormState, formData: FormData): Promise<FormState> {
  const g = await guard("contact", contactSchema, formData);
  if ("state" in g) return g.state;
  const d = g.data;
  const db = getDb();
  db.transaction(() => {
    const res = db
      .prepare("INSERT INTO contact_message (full_name,email,subject,message,created_at) VALUES (?,?,?,?,?)")
      .run(d.fullName, d.email, d.subject, d.message, now());
    recordConsent(db, "contact_message", Number(res.lastInsertRowid), "contact");
  })();
  return { ok: true };
}

export async function submitVolunteer(_prev: FormState, formData: FormData): Promise<FormState> {
  const g = await guard("volunteer", volunteerSchema, formData);
  if ("state" in g) return g.state;
  const d = g.data;

  // Certificates are validated by content before anything is stored.
  const files = filesOf(formData, "documents");
  if (files.length > MAX_FILES) return { errors: { documents: true } };
  let checked: Awaited<ReturnType<typeof validateUpload>>[];
  try {
    checked = await Promise.all(files.map(validateUpload));
  } catch (e) {
    if (e instanceof UploadError) return { errors: { documents: true }, values: textValues(formData) };
    throw e;
  }

  const db = getDb();
  db.transaction(() => {
    const res = db
      .prepare(
        `INSERT INTO volunteer_application
           (full_name,email,phone,sport,city,availability,experience,tax_id,birth_date,qualification,qualification_detail,share_data,created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      )
      .run(
        d.fullName, d.email, d.phone || null, d.sport, d.city, d.availability, d.experience || null,
        normalizeTaxId(d.taxId), d.birthDate, d.qualification, d.qualificationDetail, d.shareData === "on" ? 1 : 0, now(),
      );
    const id = Number(res.lastInsertRowid);
    files.forEach((file, i) => {
      const stored = storeUpload(file, checked[i]);
      db.prepare(
        "INSERT INTO volunteer_document (volunteer_id, original_name, mime, size_bytes, stored_name, created_at) VALUES (?,?,?,?,?,?)",
      ).run(id, stored.originalName, stored.mime, stored.size, stored.storedName, now());
    });
    recordConsent(db, "volunteer", id, "volunteering");
    if (files.length > 0) recordConsent(db, "volunteer", id, "qualification_documents");
    recordConsent(db, "volunteer", id, "adult_and_qualification_declaration");
    if (d.shareData === "on") recordConsent(db, "volunteer", id, "share_with_foundations");
  })();
  return { ok: true };
}

/** The donor cancels a temporary donation from the private status page (the token is the credential). */
export async function cancelSubscriptionAction(formData: FormData): Promise<void> {
  const token = String(formData.get("token") ?? "");
  const locale = localeOf(formData);
  if (/^[a-f0-9]{32}$/.test(token) && allow(await clientKey("cancel"), 8, 10 * 60 * 1000)) {
    cancelSubscription(getDb(), token);
  }
  redirect(`/${locale}/donate/status/${token}`);
}

export async function submitScholarship(_prev: FormState, formData: FormData): Promise<FormState> {
  const g = await guard("scholarship", scholarshipSchema, formData);
  if ("state" in g) return g.state;
  const d = g.data;
  const db = getDb();
  db.transaction(() => {
    const res = db
      .prepare(
        `INSERT INTO scholarship_request
           (child_name,child_birth_date,guardian_name,guardian_tax_id,guardian_email,guardian_phone,sport,center,kind,motivation,guardian_authorization,created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,1,?)`,
      )
      .run(
        d.childName, d.childBirthDate, d.guardianName, normalizeTaxId(d.guardianTaxId), d.guardianEmail,
        d.guardianPhone || null, d.sport, d.center || null, d.kind, d.motivation, now(),
      );
    const id = Number(res.lastInsertRowid);
    recordConsent(db, "scholarship_request", id, "scholarship");
    recordConsent(db, "scholarship_request", id, "legal_guardian_authorization");
  })();
  return { ok: true };
}

export async function submitWorkshop(_prev: FormState, formData: FormData): Promise<FormState> {
  const g = await guard("workshop", workshopSchema, formData);
  if ("state" in g) return g.state;
  const d = g.data;
  const db = getDb();
  db.transaction(() => {
    const res = db
      .prepare(
        "INSERT INTO workshop_signup (workshop,guardian_name,email,phone,child_age,created_at) VALUES (?,?,?,?,?,?)",
      )
      .run(d.workshop, d.guardianName, d.email, d.phone || null, d.childAge, now());
    recordConsent(db, "workshop_signup", Number(res.lastInsertRowid), "workshop");
  })();
  return { ok: true };
}
export async function submitTeamRequest(_prev: FormState, formData: FormData): Promise<FormState> {
  const g = await guard("team", teamRequestSchema, formData);
  if ("state" in g) return g.state;
  const d = g.data;
  const db = getDb();
  db.transaction(() => {
    const res = db
      .prepare(
        `INSERT INTO team_request (team_name,contact_name,email,sport,city,need,amount_cents,created_at)
         VALUES (?,?,?,?,?,?,?,?)`,
      )
      .run(d.teamName, d.contactName, d.email, d.sport, d.city, d.need, d.amount ? Math.round(d.amount * 100) : null, now());
    recordConsent(db, "team_request", Number(res.lastInsertRowid), "team_support");
  })();
  return { ok: true };
}

export async function submitDataRequest(_prev: FormState, formData: FormData): Promise<FormState> {
  const g = await guard("data-request", dataRequestSchema, formData);
  if ("state" in g) return g.state;
  const d = g.data;
  const db = getDb();
  const donor = db.prepare("SELECT id FROM donor WHERE lower(email) = ?").get(d.email) as { id: number } | undefined;
  // The same answer is shown whether or not the email exists, to avoid revealing who is a donor.
  db.prepare("INSERT INTO data_request (donor_id,email,type,created_at) VALUES (?,?,?,?)").run(
    donor?.id ?? null,
    d.email,
    d.type,
    now(),
  );
  return { ok: true };
}

