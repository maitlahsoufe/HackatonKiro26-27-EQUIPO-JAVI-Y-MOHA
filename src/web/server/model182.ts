/**
 * Modelo 182 (declaración informativa de donativos, donaciones y aportaciones recibidas).
 * Generates the AEAT fixed-width file (records of 250 characters) following the "Diseños de registro"
 * of exercise 2025: one type-1 record (declarant) followed by one type-2 record per declared donor and rate.
 *
 * Draft for the prototype: the entity must still review the file with the AEAT tool before filing it.
 */
import type Database from "better-sqlite3";
import { isProvinceCode } from "./provinces";

type Db = Database.Database;

export const RECORD_LENGTH = 250;

export type Nature = "F" | "J";
export type Recurrence182 = "1" | "2";

export interface DeclaredLine {
  donorId: number;
  taxId: string;
  /** Already formatted as the model requires: "SURNAME1 SURNAME2 NAME" or company name. */
  name: string;
  provinceCode: string;
  /** Key A: donation not included in priority patronage programs. */
  key: "A";
  /** Deduction percentage, e.g. 80 or 40. */
  percentage: number;
  amountCents: number;
  nature: Nature;
  recurrence: Recurrence182;
  warnings: string[];
}

export interface Model182Result {
  year: number;
  content: string;
  lines: DeclaredLine[];
  totalCents: number;
  warnings: string[];
}

export interface EntityData {
  name: string;
  tax_id: string;
  contact_person: string | null;
  contact_phone: string | null;
  bizum_phone: string | null;
}

// ---------- Formatting helpers ----------

/** Uppercase, no accents (keeping Ñ and Ç, which the AEAT accepts) and no special characters. */
export function toModelText(value: string): string {
  return value
    .toUpperCase()
    .replace(/Ñ/g, "\u0001")
    .replace(/Ç/g, "\u0002")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\u0001/g, "Ñ")
    .replace(/\u0002/g, "Ç")
    .replace(/[^A-Z0-9ÑÇ ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Alphanumeric field: left aligned, padded with spaces on the right, truncated to `len`. */
export function alpha(value: string, len: number): string {
  return toModelText(value).slice(0, len).padEnd(len, " ");
}

/** Numeric field: right aligned and padded with zeros on the left. */
export function num(value: number | string, len: number): string {
  const digits = String(value).replace(/\D/g, "");
  if (digits.length > len) throw new Error(`Numeric value ${digits} does not fit in ${len} positions`);
  return digits.padStart(len, "0");
}

/** Tax id: right aligned, zero filled on the left (last position is the control character). */
export function taxIdField(taxId: string): string {
  return toModelText(taxId).replace(/ /g, "").padStart(9, "0").slice(-9);
}

export const blank = (len: number) => " ".repeat(len);

/** Percentage 80 -> "08000" (3 integer + 2 decimal positions). */
export function percentField(percentage: number): string {
  return num(Math.round(percentage * 100), 5);
}

// ---------- Tax rules ----------

/**
 * Recurrent donor (Ley 49/2002, art. 19.1): donations to the same entity in the two previous years
 * and amounts in the previous year and in this one equal or higher than the year before.
 */
export function isRecurrent(thisYearCents: number, prevCents: number, prev2Cents: number): boolean {
  return prev2Cents > 0 && prevCents >= prev2Cents && thisYearCents >= prevCents;
}

/**
 * Deduction percentage to declare (exercise 2025 onwards).
 * People (IRPF): 80 % up to 250 EUR; above that the percentage of the excess (40 %, 45 % if recurrent).
 * Companies (Impuesto sobre Sociedades): 40 %, 50 % if recurrent.
 */
export function deductionPercentage(nature: Nature, baseCents: number, recurrent: boolean): number {
  if (nature === "J") return recurrent ? 50 : 40;
  if (baseCents <= 25000) return 80;
  return recurrent ? 45 : 40;
}

/**
 * Estimated tax deduction in cents (Ley 49/2002, arts. 19 and 20, from 2024).
 * People: 80 % of the first 250 EUR and 40 % of the rest (45 % if recurrent).
 * Companies: 40 % (50 % if recurrent). Indicative: limits on the taxable base are not applied.
 */
export function estimateDeduction(nature: Nature, baseCents: number, recurrent: boolean): number {
  if (baseCents <= 0) return 0;
  if (nature === "J") return Math.round(baseCents * (recurrent ? 0.5 : 0.4));
  const first = Math.min(baseCents, 25000);
  const rest = baseCents - first;
  return Math.round(first * 0.8 + rest * (recurrent ? 0.45 : 0.4));
}

// ---------- Records ----------

export function formatType1(args: {
  year: number;
  declarant: EntityData;
  recordCount: number;
  totalCents: number;
}): string {
  const { year, declarant } = args;
  const phone = (declarant.contact_phone ?? declarant.bizum_phone ?? "").replace(/\D/g, "").slice(-9);
  const line =
    "1" +
    "182" +
    num(year, 4) +
    taxIdField(declarant.tax_id) +
    alpha(declarant.name, 40) +
    "T" +
    num(phone || 0, 9) +
    alpha(declarant.contact_person ?? "", 40) +
    num(0, 13) + // justificante: assigned by the AEAT when filing
    " " + // complementaria
    " " + // sustitutiva
    num(0, 13) + // declaración anterior
    num(args.recordCount, 9) +
    num(args.totalCents, 15) +
    "1" + // naturaleza: entidad beneficiaria Ley 49/2002 (Título III)
    blank(77) +
    blank(13);
  return assertLength(line, 1);
}

export function formatType2(args: { year: number; declarantTaxId: string; line: DeclaredLine }): string {
  const l = args.line;
  const line =
    "2" +
    "182" +
    num(args.year, 4) +
    taxIdField(args.declarantTaxId) +
    taxIdField(l.taxId) +
    blank(9) + // representante legal (menores de 14 años)
    alpha(l.name, 40) +
    num(l.provinceCode, 2) +
    l.key +
    percentField(l.percentage) +
    num(l.amountCents, 13) +
    " " + // en especie
    num(0, 2) + // deducción CCAA
    num(0, 5) + // % deducción CCAA
    l.nature +
    " " + // revocación
    num(0, 4) + // ejercicio de la donación revocada
    " " + // tipo de bien
    blank(20) + // identificación del bien
    l.recurrence +
    blank(9) + // NIF titular patrimonio protegido
    blank(40) + // apellidos y nombre del titular
    blank(69);
  return assertLength(line, 2);
}

function assertLength(line: string, type: number): string {
  if (line.length !== RECORD_LENGTH) {
    throw new Error(`Modelo 182 record type ${type} has ${line.length} characters, expected ${RECORD_LENGTH}`);
  }
  return line;
}

// ---------- Data ----------

interface DonorYearRow {
  donor_id: number;
  kind: "PERSON" | "COMPANY";
  full_name: string;
  tax_id: string;
  given_name: string | null;
  surname1: string | null;
  surname2: string | null;
  province_code: string | null;
  total: number;
}

function yearTotals(db: Db, year: number, donorId?: number): Map<number, number> {
  const rows = db
    .prepare(
      `SELECT donor_id, SUM(amount_cents) AS total FROM donation
       WHERE status = 'COMPLETED' AND substr(donated_at,1,4) = ? ${donorId ? "AND donor_id = ?" : ""}
       GROUP BY donor_id`,
    )
    .all(...(donorId ? [String(year), donorId] : [String(year)])) as { donor_id: number; total: number }[];
  return new Map(rows.map((r) => [r.donor_id, r.total]));
}

export function declaredName(row: Pick<DonorYearRow, "kind" | "full_name" | "given_name" | "surname1" | "surname2">): {
  name: string;
  complete: boolean;
} {
  if (row.kind === "COMPANY") return { name: row.full_name, complete: true };
  if (row.given_name && row.surname1) {
    return { name: [row.surname1, row.surname2 ?? "", row.given_name].filter(Boolean).join(" "), complete: true };
  }
  return { name: row.full_name, complete: false };
}

export function buildLines(db: Db, year: number, donorId?: number): DeclaredLine[] {
  const current = yearTotals(db, year, donorId);
  if (current.size === 0) return [];
  const prev = yearTotals(db, year - 1, donorId);
  const prev2 = yearTotals(db, year - 2, donorId);
  const donors = db
    .prepare(
      `SELECT id AS donor_id, kind, full_name, tax_id, given_name, surname1, surname2, province_code FROM donor
       WHERE id IN (${[...current.keys()].map(() => "?").join(",")}) ORDER BY id`,
    )
    .all(...current.keys()) as Omit<DonorYearRow, "total">[];
  return donors.map((d) => {
    const total = current.get(d.donor_id) ?? 0;
    const nature: Nature = d.kind === "COMPANY" ? "J" : "F";
    const recurrent = isRecurrent(total, prev.get(d.donor_id) ?? 0, prev2.get(d.donor_id) ?? 0);
    const { name, complete } = declaredName(d);
    const warnings: string[] = [];
    if (!complete) warnings.push("NAME_NOT_SPLIT");
    const provinceOk = d.province_code !== null && isProvinceCode(d.province_code);
    if (!provinceOk) warnings.push("NO_PROVINCE");
    return {
      donorId: d.donor_id,
      taxId: d.tax_id,
      name,
      provinceCode: provinceOk ? (d.province_code as string) : "00",
      key: "A" as const,
      percentage: deductionPercentage(nature, total, recurrent),
      amountCents: total,
      nature,
      recurrence: (recurrent ? "1" : "2") as Recurrence182,
      warnings,
    };
  });
}

export class Model182Error extends Error {}

/** Builds the whole file for a fiscal year, or only for one donor (their own record). */
export function buildModel182(db: Db, year: number, opts: { donorId?: number } = {}): Model182Result {
  const entity = db.prepare("SELECT * FROM entity WHERE id = 1").get() as EntityData | undefined;
  if (!entity) throw new Model182Error("ENTITY_MISSING");
  const lines = buildLines(db, year, opts.donorId);
  const totalCents = lines.reduce((sum, l) => sum + l.amountCents, 0);
  const records = [
    formatType1({ year, declarant: entity, recordCount: lines.length, totalCents }),
    ...lines.map((line) => formatType2({ year, declarantTaxId: entity.tax_id, line })),
  ];
  const warnings = [...new Set(lines.flatMap((l) => l.warnings))];
  if (!entity.contact_person || !(entity.contact_phone ?? entity.bizum_phone)) warnings.push("NO_CONTACT_PERSON");
  return { year, content: records.join("\r\n") + "\r\n", lines, totalCents, warnings };
}
