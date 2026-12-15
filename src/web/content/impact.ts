/**
 * Synthetic demo figures for the transparency page. They are fictitious and labelled as such in the UI.
 * Amounts are in euros.
 */
import type { DonationPurpose } from "@/server/constants";

export const IMPACT_YEAR = 2026;

/** Donations received per month of IMPACT_YEAR (January to December). */
export const MONTHLY: readonly number[] = [
  18200, 21400, 24800, 22100, 27300, 31200, 26800, 19900, 29400, 33600, 38900, 51400,
];

/** Where the money went, by purpose. */
export const BY_PURPOSE: readonly { purpose: DonationPurpose; amount: number; color: string }[] = [
  { purpose: "EQUIPMENT", amount: 96000, color: "#6d28d9" },
  { purpose: "PROSTHETICS", amount: 82000, color: "#0f766e" },
  { purpose: "WORKSHOPS", amount: 61000, color: "#b45309" },
  { purpose: "TRAVEL", amount: 47000, color: "#be185d" },
  { purpose: "FEES", amount: 34000, color: "#1d4ed8" },
  { purpose: "GENERAL", amount: 25000, color: "#475569" },
];

/** Position of each autonomous community on the tile map (7 columns x 5 rows) and funds received. */
export const REGIONS: readonly { code: string; name: string; col: number; row: number; amount: number; teams: number }[] = [
  { code: "GA", name: "Galicia", col: 0, row: 0, amount: 21000, teams: 11 },
  { code: "AS", name: "Asturias", col: 1, row: 0, amount: 9500, teams: 5 },
  { code: "CB", name: "Cantabria", col: 2, row: 0, amount: 6200, teams: 3 },
  { code: "PV", name: "País Vasco", col: 3, row: 0, amount: 27800, teams: 14 },
  { code: "NA", name: "Navarra", col: 4, row: 0, amount: 8100, teams: 4 },
  { code: "CT", name: "Cataluña", col: 5, row: 0, amount: 48000, teams: 29 },
  { code: "CL", name: "Castilla y León", col: 2, row: 1, amount: 17400, teams: 9 },
  { code: "RI", name: "La Rioja", col: 3, row: 1, amount: 3100, teams: 2 },
  { code: "AR", name: "Aragón", col: 4, row: 1, amount: 12900, teams: 6 },
  { code: "EX", name: "Extremadura", col: 1, row: 2, amount: 11800, teams: 6 },
  { code: "MD", name: "Madrid", col: 2, row: 2, amount: 52000, teams: 31 },
  { code: "CM", name: "Castilla-La Mancha", col: 3, row: 2, amount: 14300, teams: 8 },
  { code: "VC", name: "C. Valenciana", col: 4, row: 2, amount: 33600, teams: 19 },
  { code: "IB", name: "Illes Balears", col: 6, row: 2, amount: 7600, teams: 4 },
  { code: "AN", name: "Andalucía", col: 2, row: 3, amount: 42000, teams: 26 },
  { code: "MU", name: "Región de Murcia", col: 4, row: 3, amount: 11900, teams: 5 },
  { code: "CN", name: "Canarias", col: 0, row: 4, amount: 14600, teams: 7 },
  { code: "CE", name: "Ceuta", col: 2, row: 4, amount: 1700, teams: 1 },
  { code: "ML", name: "Melilla", col: 3, row: 4, amount: 1500, teams: 1 },
];

export const total = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

/** Intensity level 0-4 of a value relative to the maximum, for the map colours. */
export function level(value: number, max: number): 0 | 1 | 2 | 3 | 4 {
  const ratio = value / max;
  if (ratio > 0.75) return 4;
  if (ratio > 0.5) return 3;
  if (ratio > 0.25) return 2;
  if (ratio > 0.1) return 1;
  return 0;
}
