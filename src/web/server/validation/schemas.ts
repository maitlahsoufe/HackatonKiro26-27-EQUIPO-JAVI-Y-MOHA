import { z } from "zod";
import { DONATION_PURPOSES } from "../constants";
import { isProvinceCode } from "../provinces";
import { isValidTaxId, taxIdKind } from "./taxId";

const text = (max: number) => z.string().trim().min(1).max(max);
const checkbox = z.literal("on");

const optionalText = (max: number) => z.string().trim().max(max).optional();
const email = z.string().trim().toLowerCase().email().max(200);
const adultOnly = (iso: string) => isAdult(iso);

/** True when the person born on `birthDate` (YYYY-MM-DD) is at least 18 years old on `today`. */
export function isAdult(birthDate: string, today = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return false;
  const born = new Date(`${birthDate}T00:00:00Z`);
  if (Number.isNaN(born.getTime())) return false;
  const limit = new Date(Date.UTC(today.getUTCFullYear() - 18, today.getUTCMonth(), today.getUTCDate()));
  return born <= limit && born.getUTCFullYear() >= 1900;
}

export const donationSchema = z
  .object({
    kind: z.enum(["PERSON", "COMPANY"]),
    fullName: optionalText(150), // company name
    givenName: optionalText(60),
    surname1: optionalText(60),
    surname2: optionalText(60),
    taxId: z.string().trim().refine(isValidTaxId, "taxId"),
    province: z.string().refine(isProvinceCode, "province"),
    postalCode: z.string().trim().regex(/^\d{5}$/, "postalCode"),
    email,
    address: text(250),
    amount: z.coerce.number().min(1).max(100000),
    method: z.enum(["TRANSFER", "BIZUM", "GOOGLE_PAY", "APPLE_PAY"]),
    recurrence: z.enum(["NONE", "MONTHLY", "QUARTERLY", "YEARLY"]).default("NONE"),
    purpose: z.enum(DONATION_PURPOSES).default("GENERAL"),
    consent: checkbox,
    shareData: checkbox.optional(),
    website: z.string().max(0).optional(), // honeypot
  })
  .superRefine((d, ctx) => {
    const kind = taxIdKind(d.taxId);
    // The first two digits of a Spanish postal code are the province code.
    if (/^\d{5}$/.test(d.postalCode) && isProvinceCode(d.province) && d.postalCode.slice(0, 2) !== d.province) {
      ctx.addIssue({ code: "custom", path: ["postalCode"], message: "postalCode" });
    }
    if (d.kind === "PERSON") {
      if (!d.givenName) ctx.addIssue({ code: "custom", path: ["givenName"], message: "required" });
      if (!d.surname1) ctx.addIssue({ code: "custom", path: ["surname1"], message: "required" });
      if (kind === "CIF") ctx.addIssue({ code: "custom", path: ["taxId"], message: "taxId" });
    } else {
      if (!d.fullName) ctx.addIssue({ code: "custom", path: ["fullName"], message: "required" });
      if (kind && kind !== "CIF") ctx.addIssue({ code: "custom", path: ["taxId"], message: "taxId" });
    }
  });

export const QUALIFICATIONS = ["COACH", "PHYSICAL_EDUCATION", "PHYSIO", "PSYCHOLOGY", "EDUCATION", "OTHER"] as const;

export const volunteerSchema = z.object({
  fullName: text(150),
  taxId: z
    .string()
    .trim()
    .refine((v) => {
      const k = taxIdKind(v);
      return k === "DNI" || k === "NIE";
    }, "taxId"),
  birthDate: z.string().refine(adultOnly, "adult"),
  email,
  phone: optionalText(30),
  sport: text(80),
  city: text(80),
  qualification: z.enum(QUALIFICATIONS),
  qualificationDetail: text(200),
  availability: text(300),
  experience: optionalText(1000),
  confirmAdult: checkbox,
  confirmDegree: checkbox,
  confirmClearance: checkbox,
  consent: checkbox,
  shareData: checkbox.optional(),
  website: z.string().max(0).optional(),
});

export const SCHOLARSHIP_KINDS = ["LODGING", "MATERIAL", "FINANCIAL"] as const;

/** Scholarship application. A parent or legal guardian (adult) applies on behalf of the child. */
export const scholarshipSchema = z.object({
  childName: text(100),
  childBirthDate: z.string().refine((v) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
    const born = new Date(`${v}T00:00:00Z`);
    const now = new Date();
    const age = (now.getTime() - born.getTime()) / (365.25 * 24 * 3600 * 1000);
    return !Number.isNaN(age) && age >= 5 && age < 18;
  }, "childBirthDate"),
  guardianName: text(150),
  guardianTaxId: z
    .string()
    .trim()
    .refine((v) => {
      const k = taxIdKind(v);
      return k === "DNI" || k === "NIE";
    }, "taxId"),
  guardianEmail: email,
  guardianPhone: optionalText(30),
  sport: text(80),
  center: optionalText(80),
  kind: z.enum(SCHOLARSHIP_KINDS),
  motivation: z.string().trim().min(50).max(2000),
  guardianAuthorization: checkbox,
  consent: checkbox,
  website: z.string().max(0).optional(),
});

export const workshopSchema = z.object({
  workshop: text(60),
  guardianName: text(150),
  email,
  phone: optionalText(30),
  childAge: z.coerce.number().int().min(3).max(18),
  consent: checkbox,
  website: z.string().max(0).optional(),
});
export const contactSchema = z.object({
  fullName: text(150),
  email: z.string().trim().toLowerCase().email().max(200),
  subject: text(150),
  message: text(2000),
  consent: checkbox,
  website: z.string().max(0).optional(),
});

export const teamRequestSchema = z.object({
  teamName: text(150),
  contactName: text(150),
  email: z.string().trim().toLowerCase().email().max(200),
  sport: text(80),
  city: text(80),
  need: text(1500),
  amount: z.coerce.number().min(0).max(1000000).optional(),
  consent: checkbox,
  website: z.string().max(0).optional(),
});

export const dataRequestSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  type: z.enum(["ACCESS", "EXPORT", "ERASE"]),
  consent: checkbox,
  website: z.string().max(0).optional(),
});

export type FormState = {
  ok?: boolean;
  /** field name -> true when invalid */
  errors?: Record<string, true>;
  /** general error code: rate | server */
  error?: string;
  values?: Record<string, string>;
};

export function toFormState(error: z.ZodError, formData: FormData): FormState {
  const errors: Record<string, true> = {};
  for (const issue of error.issues) errors[String(issue.path[0])] = true;
  const values: Record<string, string> = {};
  for (const [k, v] of formData.entries()) if (typeof v === "string" && k !== "taxId") values[k] = v;
  if (typeof formData.get("taxId") === "string") values.taxId = String(formData.get("taxId"));
  return { errors, values };
}
