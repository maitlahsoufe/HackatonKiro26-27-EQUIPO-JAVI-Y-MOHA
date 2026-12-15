import { describe, expect, it } from "vitest";
import { donationSchema, isAdult, volunteerSchema } from "./schemas";

describe("isAdult", () => {
  const today = new Date("2026-12-15T12:00:00Z");
  it("accepts people who turn 18 today or before", () => {
    expect(isAdult("2008-12-15", today)).toBe(true);
    expect(isAdult("1990-01-01", today)).toBe(true);
  });
  it("rejects minors, future dates and malformed values", () => {
    expect(isAdult("2008-12-16", today)).toBe(false);
    expect(isAdult("2030-01-01", today)).toBe(false);
    expect(isAdult("15/12/1990", today)).toBe(false);
    expect(isAdult("1800-01-01", today)).toBe(false);
  });
});

const baseDonation = {
  kind: "PERSON",
  givenName: "Lucía",
  surname1: "Ejemplo",
  surname2: "Prueba",
  taxId: "12345678Z",
  province: "28",
  postalCode: "28013",
  email: "lucia@example.org",
  address: "Calle Ficticia 1",
  amount: "25",
  method: "BIZUM",
  consent: "on",
};

describe("donationSchema", () => {
  it("accepts a person with the data needed for the Modelo 182", () => {
    expect(donationSchema.safeParse(baseDonation).success).toBe(true);
  });
  it("requires given name, first surname and a valid province", () => {
    const r = donationSchema.safeParse({ ...baseDonation, givenName: "", surname1: "", province: "77" });
    expect(r.success).toBe(false);
    if (!r.success) {
      const paths = r.error.issues.map((i) => i.path[0]);
      expect(paths).toEqual(expect.arrayContaining(["givenName", "surname1", "province"]));
    }
  });
  it("does not accept a CIF for a person nor a DNI for a company", () => {
    expect(donationSchema.safeParse({ ...baseDonation, taxId: "B12345674" }).success).toBe(false);
    expect(
      donationSchema.safeParse({ ...baseDonation, kind: "COMPANY", fullName: "Demo S.L.", taxId: "12345678Z" }).success,
    ).toBe(false);
    expect(
      donationSchema.safeParse({ ...baseDonation, kind: "COMPANY", fullName: "Demo S.L.", taxId: "B12345674" }).success,
    ).toBe(true);
  });
  it("requires a postal code of five digits that matches the province", () => {
    expect(donationSchema.safeParse({ ...baseDonation, postalCode: "0801" }).success).toBe(false);
    expect(donationSchema.safeParse({ ...baseDonation, postalCode: "08001" }).success).toBe(false); // Barcelona, not Madrid
  });
  it("accepts the quarterly frequency of temporary donations", () => {
    const r = donationSchema.safeParse({ ...baseDonation, recurrence: "QUARTERLY" });
    expect(r.success && r.data.recurrence).toBe("QUARTERLY");
  });
  it("keeps the data sharing consent optional", () => {
    const r = donationSchema.safeParse({ ...baseDonation, shareData: "on" });
    expect(r.success && r.data.shareData).toBe("on");
  });
});

describe("volunteerSchema", () => {
  const base = {
    fullName: "Pablo Voluntario Demo",
    taxId: "00000000T",
    birthDate: "1990-05-05",
    email: "pablo@example.org",
    sport: "Baloncesto",
    city: "Madrid",
    qualification: "COACH",
    qualificationDetail: "Técnico deportivo nivel 1",
    availability: "Martes tarde",
    confirmAdult: "on",
    confirmDegree: "on",
    confirmClearance: "on",
    consent: "on",
  };
  it("accepts an adult with a qualification", () => {
    expect(volunteerSchema.safeParse(base).success).toBe(true);
  });
  it("rejects minors and missing declarations", () => {
    expect(volunteerSchema.safeParse({ ...base, birthDate: "2015-01-01" }).success).toBe(false);
    expect(volunteerSchema.safeParse({ ...base, confirmDegree: undefined }).success).toBe(false);
    expect(volunteerSchema.safeParse({ ...base, confirmClearance: undefined }).success).toBe(false);
  });
  it("requires a personal DNI or NIE", () => {
    expect(volunteerSchema.safeParse({ ...base, taxId: "B12345674" }).success).toBe(false);
  });
});
