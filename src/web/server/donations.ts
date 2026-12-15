import { randomBytes } from "node:crypto";
import type Database from "better-sqlite3";
import { DONATION_PURPOSES, type DonationPurpose } from "./constants";
import { normalizeTaxId } from "./validation/taxId";

type Db = Database.Database;

export const LEGAL_VERSION = "2026-12-draft-1";

export type PaymentMethod = "TRANSFER" | "BIZUM" | "GOOGLE_PAY" | "APPLE_PAY";
export type Recurrence = "NONE" | "MONTHLY" | "QUARTERLY" | "YEARLY";

export interface DonorInput {
  kind: "PERSON" | "COMPANY";
  fullName: string;
  taxId: string;
  email: string;
  address: string;
  locale: string;
  /** Model 182 data (people only). */
  givenName?: string;
  surname1?: string;
  surname2?: string;
  /** Two-digit province code used by the Modelo 182. */
  provinceCode?: string;
  postalCode?: string;
  /** Explicit consent to share data with partner foundations. */
  shareData?: boolean;
}

export { DONATION_PURPOSES, type DonationPurpose };

export interface DonationRow {
  id: number;
  donor_id: number;
  amount_cents: number;
  currency: string;
  method: PaymentMethod;
  status: "PENDING" | "COMPLETED" | "FAILED" | "REFUNDED";
  recurrence: Recurrence;
  purpose: DonationPurpose;
  reference: string;
  public_token: string;
  provider_ref: string | null;
  donated_at: string;
  created_at: string;
  subscription_status: "ACTIVE" | "CANCELLED" | null;
  cancelled_at: string | null;
}

function nextSequence(db: Db, name: string): number {
  db.prepare(
    "INSERT INTO sequence (name, value) VALUES (?, 1) ON CONFLICT(name) DO UPDATE SET value = value + 1",
  ).run(name);
  return (db.prepare("SELECT value FROM sequence WHERE name = ?").get(name) as { value: number }).value;
}

const pad = (n: number) => String(n).padStart(6, "0");

export function recordConsent(
  db: Db,
  subjectType: string,
  subjectId: number,
  purpose: string,
  now = new Date(),
): void {
  db.prepare(
    "INSERT INTO consent_record (subject_type, subject_id, purpose, document_version, accepted_at) VALUES (?,?,?,?,?)",
  ).run(subjectType, subjectId, purpose, LEGAL_VERSION, now.toISOString());
}

/** Creates the donor or refreshes contact data of the donor with the same tax id. */
export function upsertDonor(db: Db, input: DonorInput, now = new Date()): number {
  const taxId = normalizeTaxId(input.taxId);
  const existing = db.prepare("SELECT id FROM donor WHERE tax_id = ?").get(taxId) as { id: number } | undefined;
  if (existing) {
    db.prepare(
      `UPDATE donor SET full_name=?, email=?, address=?, locale=?, kind=?, erased_at=NULL,
         given_name=COALESCE(?, given_name), surname1=COALESCE(?, surname1), surname2=COALESCE(?, surname2),
         province_code=COALESCE(?, province_code), postal_code=COALESCE(?, postal_code), share_data=? WHERE id=?`,
    ).run(
      input.fullName, input.email, input.address, input.locale, input.kind,
      input.givenName ?? null, input.surname1 ?? null, input.surname2 ?? null, input.provinceCode ?? null,
      input.postalCode ?? null, input.shareData ? 1 : 0, existing.id,
    );
    return existing.id;
  }
  const res = db
    .prepare(
      `INSERT INTO donor (kind, full_name, tax_id, email, address, locale, created_at, given_name, surname1, surname2, province_code, postal_code, share_data)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    )
    .run(
      input.kind, input.fullName, taxId, input.email, input.address, input.locale, now.toISOString(),
      input.givenName ?? null, input.surname1 ?? null, input.surname2 ?? null, input.provinceCode ?? null,
      input.postalCode ?? null, input.shareData ? 1 : 0,
    );
  return Number(res.lastInsertRowid);
}

export function createDonation(
  db: Db,
  args: {
    donorId: number;
    amountCents: number;
    method: PaymentMethod;
    recurrence: Recurrence;
    purpose?: DonationPurpose;
  },
  now = new Date(),
): DonationRow {
  if (!Number.isInteger(args.amountCents) || args.amountCents <= 0) {
    throw new Error("Amount must be a positive integer number of cents");
  }
  return db.transaction(() => {
    const reference = `DON-${now.getUTCFullYear()}-${pad(nextSequence(db, `donation-${now.getUTCFullYear()}`))}`;
    const iso = now.toISOString();
    const res = db
      .prepare(
        `INSERT INTO donation (donor_id, amount_cents, method, status, recurrence, purpose, reference, public_token, donated_at, created_at, subscription_status)
         VALUES (?,?,?,'PENDING',?,?,?,?,?,?,?)`,
      )
      .run(
        args.donorId, args.amountCents, args.method, args.recurrence, args.purpose ?? "GENERAL", reference,
        randomBytes(16).toString("hex"), iso, iso, args.recurrence === "NONE" ? null : "ACTIVE",
      );
    return db.prepare("SELECT * FROM donation WHERE id = ?").get(res.lastInsertRowid) as DonationRow;
  })();
}

export function completeDonation(db: Db, reference: string, providerRef: string | null, now = new Date()): boolean {
  const res = db
    .prepare(
      "UPDATE donation SET status='COMPLETED', provider_ref=?, donated_at=? WHERE reference=? AND status='PENDING'",
    )
    .run(providerRef, now.toISOString(), reference);
  return res.changes === 1;
}

/** Marks a completed donation as refunded. It stops counting for certificates and the Modelo 182. */
export function refundDonation(db: Db, donationId: number, now = new Date()): boolean {
  return (
    db
      .prepare(
        `UPDATE donation SET status='REFUNDED',
           subscription_status = CASE WHEN recurrence <> 'NONE' THEN 'CANCELLED' ELSE subscription_status END,
           cancelled_at = CASE WHEN recurrence <> 'NONE' THEN COALESCE(cancelled_at, ?) ELSE cancelled_at END
         WHERE id = ? AND status = 'COMPLETED'`,
      )
      .run(now.toISOString(), donationId).changes === 1
  );
}

/** Cancels a pending donation (for example an abandoned payment). */
export function failDonationById(db: Db, donationId: number): boolean {
  return db.prepare("UPDATE donation SET status='FAILED' WHERE id=? AND status='PENDING'").run(donationId).changes === 1;
}
export function failDonation(db: Db, reference: string): boolean {
  return db.prepare("UPDATE donation SET status='FAILED' WHERE reference=? AND status='PENDING'").run(reference).changes === 1;
}

export interface CertificateRow {
  id: number;
  number: string;
  kind: "SINGLE" | "ANNUAL";
  donor_id: number;
  donation_id: number | null;
  year: number | null;
  verify_code: string;
  access_token: string;
  issued_at: string;
}

export class CertificateError extends Error {}

function assertEntityComplete(db: Db): void {
  const e = db.prepare("SELECT * FROM entity WHERE id = 1").get() as
    | { name: string; tax_id: string; address: string; law49_regime: number }
    | undefined;
  if (!e || !e.name || !e.tax_id || !e.address) throw new CertificateError("ENTITY_INCOMPLETE");
  if (e.law49_regime !== 1) throw new CertificateError("ENTITY_NOT_LAW49");
}

function verifyCode(): string {
  // 12 chars, no ambiguous characters.
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(12);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

/**
 * Returns the certificate that covers a completed donation. There is a single ANNUAL certificate per donor and
 * fiscal year: the first donation of the year creates it and later ones reuse it. Its PDF is built from the
 * donations stored at download time, so new donations appear in the same document automatically.
 */
export function issueCertificate(db: Db, donationId: number, now = new Date()): CertificateRow {
  return db.transaction(() => {
    const existing = db.prepare("SELECT * FROM certificate WHERE donation_id = ?").get(donationId) as
      | CertificateRow
      | undefined;
    if (existing) return existing;

    const donation = db.prepare("SELECT * FROM donation WHERE id = ?").get(donationId) as DonationRow | undefined;
    if (!donation) throw new CertificateError("DONATION_NOT_FOUND");
    if (donation.status !== "COMPLETED") throw new CertificateError("DONATION_NOT_COMPLETED");
    return issueAnnualCertificate(db, donation.donor_id, new Date(donation.donated_at).getUTCFullYear(), now);
  })();
}

/** Issues the annual certificate: all completed donations of a donor in a fiscal year. */
export function issueAnnualCertificate(db: Db, donorId: number, year: number, now = new Date()): CertificateRow {
  return db.transaction(() => {
    const existing = db
      .prepare("SELECT * FROM certificate WHERE kind='ANNUAL' AND donor_id=? AND year=?")
      .get(donorId, year) as CertificateRow | undefined;
    if (existing) return existing;
    assertEntityComplete(db);
    const count = db
      .prepare(
        "SELECT COUNT(*) c FROM donation WHERE donor_id=? AND status='COMPLETED' AND substr(donated_at,1,4)=?",
      )
      .get(donorId, String(year)) as { c: number };
    if (count.c === 0) throw new CertificateError("NO_DONATIONS");

    const number = `CERT-${now.getUTCFullYear()}-${pad(nextSequence(db, `certificate-${now.getUTCFullYear()}`))}`;
    const res = db
      .prepare(
        `INSERT INTO certificate (number, kind, donor_id, donation_id, year, verify_code, access_token, issued_at)
         VALUES (?, 'ANNUAL', ?, NULL, ?, ?, ?, ?)`,
      )
      .run(number, donorId, year, verifyCode(), randomBytes(16).toString("hex"), now.toISOString());
    return db.prepare("SELECT * FROM certificate WHERE id = ?").get(res.lastInsertRowid) as CertificateRow;
  })();
}

export function formatEuros(cents: number, locale: string): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" }).format(cents / 100);
}


// ---------- Subscriptions and donor history ----------

const MONTHS_PER_PERIOD: Record<Exclude<Recurrence, "NONE">, number> = { MONTHLY: 1, QUARTERLY: 3, YEARLY: 12 };

/** Date of the next charge of an active subscription (first charge is the donation itself). */
export function nextChargeDate(donatedAtIso: string, recurrence: Recurrence, today = new Date()): Date | null {
  if (recurrence === "NONE") return null;
  const step = MONTHS_PER_PERIOD[recurrence];
  const base = new Date(donatedAtIso);
  const next = new Date(base);
  let i = 0;
  while (next <= today && i < 1200) {
    i += 1;
    next.setUTCMonth(base.getUTCMonth() + step * i);
  }
  return next;
}

/** Cancels the subscription of a donation. Charges already made keep their tax validity. */
export function cancelSubscription(db: Db, publicToken: string, now = new Date()): boolean {
  return (
    db
      .prepare(
        `UPDATE donation SET subscription_status='CANCELLED', cancelled_at=?
         WHERE public_token=? AND recurrence <> 'NONE' AND subscription_status='ACTIVE'`,
      )
      .run(now.toISOString(), publicToken).changes === 1
  );
}

export interface HistoryRow {
  reference: string;
  donated_at: string;
  amount_cents: number;
  recurrence: Recurrence;
}

/** Completed donations of a donor, oldest first, for the cumulative certificate. */
export function donorHistory(db: Db, donorId: number): { rows: HistoryRow[]; totalCents: number } {
  const rows = db
    .prepare(
      `SELECT reference, donated_at, amount_cents, recurrence FROM donation
       WHERE donor_id = ? AND status = 'COMPLETED' ORDER BY donated_at, id`,
    )
    .all(donorId) as HistoryRow[];
  return { rows, totalCents: rows.reduce((sum, r) => sum + r.amount_cents, 0) };
}
