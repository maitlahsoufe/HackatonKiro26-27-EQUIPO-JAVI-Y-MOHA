import { beforeEach, describe, expect, it } from "vitest";
import type Database from "better-sqlite3";
import { createTestDb } from "./db";
import { completeDonation, createDonation, upsertDonor } from "./donations";
import {
  alpha,
  buildModel182,
  deductionPercentage,
  isRecurrent,
  num,
  percentField,
  taxIdField,
  toModelText,
} from "./model182";

let db: Database.Database;

function seed() {
  db.prepare(
    `INSERT INTO entity (id,name,tax_id,law49_regime,address,iban,contact_email,contact_person,contact_phone)
     VALUES (1,'Fair Play Kids','G12345674',1,'Calle Demo 1','ES0000000000000000000000','info@example.org','GARCIA LOPEZ MARIA','910000000')`,
  ).run();
}

function donate(donorId: number, cents: number, date: string) {
  const when = new Date(`${date}T10:00:00Z`);
  const d = createDonation(db, { donorId, amountCents: cents, method: "BIZUM", recurrence: "NONE" }, when);
  completeDonation(db, d.reference, "t", when);
}

const person = {
  kind: "PERSON" as const,
  fullName: "Lucía Ejemplo Prueba",
  givenName: "Lucía",
  surname1: "Ejemplo",
  surname2: "Prueba",
  provinceCode: "28",
  taxId: "12345678Z",
  email: "lucia@example.org",
  address: "Calle Ficticia 1",
  locale: "es",
};

beforeEach(() => {
  db = createTestDb();
  seed();
});

describe("field formatting", () => {
  it("normalizes text: uppercase, no accents, keeps Ñ", () => {
    expect(toModelText("Peña Ñandú, José-María")).toBe("PEÑA ÑANDU JOSE MARIA");
  });
  it("pads alphanumeric fields on the right and truncates", () => {
    expect(alpha("ab", 5)).toBe("AB   ");
    expect(alpha("abcdefgh", 3)).toBe("ABC");
  });
  it("pads numeric fields with zeros on the left and rejects overflow", () => {
    expect(num(5000, 13)).toBe("0000000005000");
    expect(() => num(123456, 3)).toThrow();
  });
  it("right aligns tax ids with zeros", () => {
    expect(taxIdField("12345678Z")).toBe("12345678Z");
    expect(taxIdField("1234567L")).toBe("01234567L");
  });
  it("formats percentages with two decimals", () => {
    expect(percentField(80)).toBe("08000");
    expect(percentField(37.5)).toBe("03750");
  });
});

describe("tax rules", () => {
  it("people: 80 % up to 250 EUR, 40 % above, 45 % if recurrent", () => {
    expect(deductionPercentage("F", 25000, false)).toBe(80);
    expect(deductionPercentage("F", 25001, false)).toBe(40);
    expect(deductionPercentage("F", 50000, true)).toBe(45);
  });
  it("companies: 40 %, 50 % if recurrent", () => {
    expect(deductionPercentage("J", 100000, false)).toBe(40);
    expect(deductionPercentage("J", 100000, true)).toBe(50);
  });
  it("detects recurrence from the three last years", () => {
    expect(isRecurrent(100, 100, 50)).toBe(true);
    expect(isRecurrent(100, 100, 0)).toBe(false);
    expect(isRecurrent(80, 100, 50)).toBe(false);
  });
});

describe("buildModel182", () => {
  it("writes records of exactly 250 characters with the declarant and declared data in place", () => {
    const donor = upsertDonor(db, person);
    donate(donor, 5000, "2025-03-10");
    donate(donor, 5000, "2025-09-10");
    const r = buildModel182(db, 2025);
    const rows = r.content.split("\r\n").filter(Boolean);
    expect(rows).toHaveLength(2);
    expect(rows.every((l) => l.length === 250)).toBe(true);

    const [t1, t2] = rows;
    expect(t1.slice(0, 1)).toBe("1");
    expect(t1.slice(1, 4)).toBe("182");
    expect(t1.slice(4, 8)).toBe("2025");
    expect(t1.slice(8, 17)).toBe("G12345674");
    expect(t1.slice(17, 57).trim()).toBe("FAIR PLAY KIDS");
    expect(t1.slice(57, 58)).toBe("T");
    expect(t1.slice(58, 67)).toBe("910000000");
    expect(t1.slice(135, 144)).toBe("000000001"); // number of declared records
    expect(t1.slice(144, 159)).toBe("000000000010000"); // 100.00 EUR in cents
    expect(t1.slice(159, 160)).toBe("1");

    expect(t2.slice(0, 1)).toBe("2");
    expect(t2.slice(8, 17)).toBe("G12345674");
    expect(t2.slice(17, 26)).toBe("12345678Z");
    expect(t2.slice(35, 75).trim()).toBe("EJEMPLO PRUEBA LUCIA");
    expect(t2.slice(75, 77)).toBe("28");
    expect(t2.slice(77, 78)).toBe("A");
    expect(t2.slice(78, 83)).toBe("08000");
    expect(t2.slice(83, 96)).toBe("0000000010000");
    expect(t2.slice(104, 105)).toBe("F");
    expect(t2.slice(131, 132)).toBe("2");
  });

  it("aggregates the year per donor and ignores pending and other years", () => {
    const donor = upsertDonor(db, person);
    donate(donor, 20000, "2025-02-01");
    donate(donor, 20000, "2025-06-01");
    donate(donor, 99900, "2024-06-01");
    createDonation(db, { donorId: donor, amountCents: 77700, method: "TRANSFER", recurrence: "NONE" }, new Date("2025-07-01T10:00:00Z"));
    const r = buildModel182(db, 2025);
    expect(r.lines).toHaveLength(1);
    expect(r.lines[0].amountCents).toBe(40000);
    expect(r.lines[0].percentage).toBe(40); // above 250 EUR
  });

  it("marks recurrent donors and uses the company rules", () => {
    const donor = upsertDonor(db, person);
    donate(donor, 10000, "2023-05-01");
    donate(donor, 10000, "2024-05-01");
    donate(donor, 10000, "2025-05-01");
    const company = upsertDonor(db, {
      kind: "COMPANY", fullName: "Ferretería Demo S.L.", taxId: "B12345674", email: "c@example.org",
      address: "Polígono 1", locale: "es", provinceCode: "46",
    });
    donate(company, 100000, "2025-05-05");
    const r = buildModel182(db, 2025);
    const p = r.lines.find((l) => l.donorId === donor)!;
    const c = r.lines.find((l) => l.donorId === company)!;
    expect(p.recurrence).toBe("1");
    expect(p.percentage).toBe(80);
    expect(c.nature).toBe("J");
    expect(c.percentage).toBe(40);
    expect(c.name).toBe("Ferretería Demo S.L.");
  });

  it("can be limited to a single donor and warns about missing data", () => {
    const a = upsertDonor(db, { ...person, provinceCode: undefined, givenName: undefined, surname1: undefined, surname2: undefined });
    const b = upsertDonor(db, { ...person, taxId: "00000000T", email: "b@example.org" });
    donate(a, 1000, "2025-01-10");
    donate(b, 2000, "2025-01-11");
    const r = buildModel182(db, 2025, { donorId: a });
    expect(r.lines).toHaveLength(1);
    expect(r.warnings).toContain("NO_PROVINCE");
    expect(r.warnings).toContain("NAME_NOT_SPLIT");
  });

  it("produces only the declarant record when there are no donations", () => {
    const r = buildModel182(db, 2025);
    expect(r.lines).toHaveLength(0);
    expect(r.content.split("\r\n").filter(Boolean)).toHaveLength(1);
  });
});
