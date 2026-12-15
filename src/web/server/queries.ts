import { getDb } from "./db";
import type { CertificateRow, DonationRow } from "./donations";

export interface EntityRow {
  name: string;
  tax_id: string;
  law49_regime: number;
  address: string;
  iban: string;
  bizum_phone: string | null;
  contact_email: string;
  contact_person: string | null;
  contact_phone: string | null;
}

export interface DonorRow {
  id: number;
  kind: "PERSON" | "COMPANY";
  full_name: string;
  tax_id: string;
  email: string;
  address: string;
  locale: string;
  created_at: string;
  erased_at: string | null;
  postal_code: string | null;
  province_code: string | null;
}

export function getEntity(): EntityRow | undefined {
  return getDb().prepare("SELECT * FROM entity WHERE id = 1").get() as EntityRow | undefined;
}

export function getDonationByToken(token: string): (DonationRow & { certificate_token: string | null }) | undefined {
  return getDb()
    .prepare(
      `SELECT d.*, (
         SELECT c.access_token FROM certificate c
         WHERE c.donor_id = d.donor_id
           AND (c.donation_id = d.id OR (c.kind = 'ANNUAL' AND c.year = CAST(substr(d.donated_at,1,4) AS INTEGER)))
         ORDER BY (c.kind = 'ANNUAL') DESC LIMIT 1
       ) AS certificate_token
       FROM donation d
       WHERE d.public_token = ?`,
    )
    .get(token) as (DonationRow & { certificate_token: string | null }) | undefined;
}

export function getCertificateByToken(token: string): CertificateRow | undefined {
  return getDb().prepare("SELECT * FROM certificate WHERE access_token = ?").get(token) as CertificateRow | undefined;
}

export function getCertificateByCode(code: string): CertificateRow | undefined {
  return getDb()
    .prepare("SELECT * FROM certificate WHERE verify_code = ?")
    .get(code.trim().toUpperCase()) as CertificateRow | undefined;
}

export function getDonor(id: number): DonorRow | undefined {
  return getDb().prepare("SELECT * FROM donor WHERE id = ?").get(id) as DonorRow | undefined;
}

export function getDonation(id: number): DonationRow | undefined {
  return getDb().prepare("SELECT * FROM donation WHERE id = ?").get(id) as DonationRow | undefined;
}

export function getCertificateDonations(c: CertificateRow): DonationRow[] {
  const db = getDb();
  if (c.kind === "SINGLE" && c.donation_id) {
    const d = getDonation(c.donation_id);
    return d ? [d] : [];
  }
  return db
    .prepare(
      "SELECT * FROM donation WHERE donor_id = ? AND status = 'COMPLETED' AND substr(donated_at,1,4) = ? ORDER BY donated_at",
    )
    .all(c.donor_id, String(c.year)) as DonationRow[];
}
