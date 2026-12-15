import type Database from "better-sqlite3";
import { buildLines } from "./model182";
import { PROVINCES } from "./provinces";

type Db = Database.Database;

export interface DonorYearRow {
  year: number;
  taxId: string;
  name: string;
  nature: "F" | "J";
  postalCode: string;
  province: string;
  totalCents: number;
  donations: number;
  once: number;
  temporary: number;
  recurrent: boolean;
  percentage: number;
}

/** One record per donor (NIF) and fiscal year: every completed donation of the year summed. */
export function donorYearRows(db: Db, year: number): DonorYearRow[] {
  const lines = buildLines(db, year);
  if (lines.length === 0) return [];
  const counts = db
    .prepare(
      `SELECT donor_id,
              COUNT(*) AS donations,
              SUM(CASE WHEN recurrence = 'NONE' THEN 1 ELSE 0 END) AS once,
              SUM(CASE WHEN recurrence <> 'NONE' THEN 1 ELSE 0 END) AS temporary
       FROM donation WHERE status = 'COMPLETED' AND substr(donated_at,1,4) = ? GROUP BY donor_id`,
    )
    .all(String(year)) as { donor_id: number; donations: number; once: number; temporary: number }[];
  const postal = db
    .prepare("SELECT id, postal_code FROM donor")
    .all() as { id: number; postal_code: string | null }[];
  return lines.map((l) => {
    const c = counts.find((x) => x.donor_id === l.donorId);
    return {
      year,
      taxId: l.taxId,
      name: l.name,
      nature: l.nature,
      postalCode: postal.find((p) => p.id === l.donorId)?.postal_code ?? "",
      province: PROVINCES.find((p) => p.code === l.provinceCode)?.name ?? "",
      totalCents: l.amountCents,
      donations: c?.donations ?? 0,
      once: c?.once ?? 0,
      temporary: c?.temporary ?? 0,
      recurrent: l.recurrence === "1",
      percentage: l.percentage,
    };
  });
}

/** Spreadsheet formula injection: a cell starting with these characters would be run by Excel. */
function cell(value: string | number): string {
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV for Spanish Excel: semicolon separated, UTF-8 with BOM, decimal comma. */
export function donorYearCsv(rows: DonorYearRow[]): string {
  const header = [
    "Ejercicio", "NIF", "Nombre o razon social", "Naturaleza", "Codigo postal", "Provincia",
    "Importe total (EUR)", "N. donaciones", "Unicas", "Temporales", "Recurrente (Modelo 182)", "% deduccion",
  ];
  const euros = (cents: number) => (cents / 100).toFixed(2).replace(".", ",");
  const lines = rows.map((r) =>
    [
      r.year, r.taxId, r.name, r.nature === "F" ? "Fisica" : "Juridica", r.postalCode, r.province,
      euros(r.totalCents), r.donations, r.once, r.temporary, r.recurrent ? "Si" : "No", r.percentage,
    ]
      .map(cell)
      .join(";"),
  );
  return `\uFEFF${[header.map(cell).join(";"), ...lines].join("\r\n")}\r\n`;
}
