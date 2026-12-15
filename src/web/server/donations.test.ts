import { beforeEach, describe, expect, it } from "vitest";
import type Database from "better-sqlite3";
import { createTestDb } from "./db";
import {
  CertificateError,
  completeDonation,
  createDonation,
  issueAnnualCertificate,
  issueCertificate,
  upsertDonor,
} from "./donations";

let db: Database.Database;

const donor = {
  kind: "PERSON" as const,
  fullName: "Ana Prueba Ficticia",
  taxId: "12345678Z",
  email: "ana@example.org",
  address: "Calle Falsa 123, 28000 Madrid",
  locale: "es",
};

function seedEntity(regime = 1) {
  db.prepare(
    "INSERT INTO entity (id,name,tax_id,law49_regime,address,iban,contact_email) VALUES (1,'Impulso Deportivo','G12345674',?,'Calle Demo 1','ES0000000000000000000000','info@example.org')",
  ).run(regime);
}

beforeEach(() => {
  db = createTestDb();
});

describe("donors", () => {
  it("reuses the donor with the same tax id", () => {
    const a = upsertDonor(db, donor);
    const b = upsertDonor(db, { ...donor, taxId: "12345678z", email: "nuevo@example.org" });
    expect(b).toBe(a);
    expect((db.prepare("SELECT email FROM donor WHERE id=?").get(a) as { email: string }).email).toBe("nuevo@example.org");
  });
});

describe("donations", () => {
  it("creates pending donations with sequential references", () => {
    const id = upsertDonor(db, donor);
    const d1 = createDonation(db, { donorId: id, amountCents: 5000, method: "BIZUM", recurrence: "NONE" }, new Date("2026-03-01"));
    const d2 = createDonation(db, { donorId: id, amountCents: 1000, method: "TRANSFER", recurrence: "NONE" }, new Date("2026-03-02"));
    expect(d1.status).toBe("PENDING");
    expect(d1.reference).toBe("DON-2026-000001");
    expect(d2.reference).toBe("DON-2026-000002");
  });
  it("rejects zero, negative and fractional amounts", () => {
    const id = upsertDonor(db, donor);
    for (const amountCents of [0, -5, 10.5]) {
      expect(() => createDonation(db, { donorId: id, amountCents, method: "BIZUM", recurrence: "NONE" })).toThrow();
    }
  });
  it("completes a pending donation only once", () => {
    const id = upsertDonor(db, donor);
    const d = createDonation(db, { donorId: id, amountCents: 5000, method: "GOOGLE_PAY", recurrence: "NONE" });
    expect(completeDonation(db, d.reference, "pi_1")).toBe(true);
    expect(completeDonation(db, d.reference, "pi_1")).toBe(false);
  });
});

describe("certificates", () => {
  function completed(cents = 5000, when = new Date("2026-03-01")) {
    const id = upsertDonor(db, donor);
    const d = createDonation(db, { donorId: id, amountCents: cents, method: "TRANSFER", recurrence: "NONE" }, when);
    completeDonation(db, d.reference, null, when);
    return { donorId: id, donation: d };
  }

  it("refuses to issue for a pending donation", () => {
    seedEntity();
    const id = upsertDonor(db, donor);
    const d = createDonation(db, { donorId: id, amountCents: 5000, method: "TRANSFER", recurrence: "NONE" });
    expect(() => issueCertificate(db, d.id)).toThrow(CertificateError);
  });
  it("refuses to issue without the entity record", () => {
    const { donation } = completed();
    expect(() => issueCertificate(db, donation.id)).toThrow("ENTITY_INCOMPLETE");
  });
  it("refuses to issue if the entity is not under Law 49/2002", () => {
    seedEntity(0);
    const { donation } = completed();
    expect(() => issueCertificate(db, donation.id)).toThrow("ENTITY_NOT_LAW49");
  });
  it("issues once and is idempotent", () => {
    seedEntity();
    const { donation } = completed();
    const a = issueCertificate(db, donation.id, new Date("2026-04-01"));
    const b = issueCertificate(db, donation.id);
    expect(a.id).toBe(b.id);
    expect(a.number).toBe("CERT-2026-000001");
    expect(a.verify_code).toHaveLength(12);
  });
  it("reuses one annual certificate for every donation of the same year", () => {
    seedEntity();
    const first = completed(5000, new Date("2026-03-01"));
    const ids = [first.donation.id];
    for (const month of ["2026-05-01", "2026-08-01", "2026-11-01"]) {
      const when = new Date(month);
      const d = createDonation(db, { donorId: first.donorId, amountCents: 1000, method: "TRANSFER", recurrence: "NONE" }, when);
      completeDonation(db, d.reference, null, when);
      ids.push(d.id);
    }
    const certs = ids.map((id) => issueCertificate(db, id));
    expect(new Set(certs.map((c) => c.id)).size).toBe(1);
    expect(certs[0].kind).toBe("ANNUAL");
    expect(certs[0].year).toBe(2026);
  });
  it("issues an annual certificate only when there are donations that year", () => {
    seedEntity();
    const { donorId } = completed(5000, new Date("2026-03-01"));
    expect(() => issueAnnualCertificate(db, donorId, 2025)).toThrow("NO_DONATIONS");
    const c = issueAnnualCertificate(db, donorId, 2026);
    expect(c.kind).toBe("ANNUAL");
    expect(issueAnnualCertificate(db, donorId, 2026).id).toBe(c.id);
  });
});
