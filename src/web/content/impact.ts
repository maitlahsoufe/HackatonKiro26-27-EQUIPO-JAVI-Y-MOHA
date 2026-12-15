/**
 * Synthetic demo figures for the transparency page. They are fictitious and labelled as such in the UI.
 * Amounts are in euros.
 */
import type { DonationPurpose } from "@/server/constants";

export const IMPACT_YEAR = 2026;

/** Donations received per month of IMPACT_YEAR (January to December). */
export const MONTHLY: readonly number[] = [
  17845, 21392, 24710, 22064, 27538, 31179, 26903, 19427, 29386, 33751, 38964, 51892,
];

/** Where the money went, by purpose. */
export const BY_PURPOSE: readonly { purpose: DonationPurpose; amount: number; color: string }[] = [
  { purpose: "EQUIPMENT", amount: 96311, color: "#6d28d9" },
  { purpose: "PROSTHETICS", amount: 81577, color: "#0f766e" },
  { purpose: "WORKSHOPS", amount: 61144, color: "#b45309" },
  { purpose: "TRAVEL", amount: 46682, color: "#be185d" },
  { purpose: "FEES", amount: 34435, color: "#1d4ed8" },
  { purpose: "GENERAL", amount: 24902, color: "#475569" },
];

/** Position of each autonomous community on the tile map (7 columns x 5 rows) and funds received. */
export const REGIONS: readonly { code: string; name: string; col: number; row: number; amount: number; teams: number }[] = [
  { code: "GA", name: "Galicia", col: 0, row: 0, amount: 21147, teams: 11 },
  { code: "AS", name: "Asturias", col: 1, row: 0, amount: 9417, teams: 5 },
  { code: "CB", name: "Cantabria", col: 2, row: 0, amount: 6291, teams: 3 },
  { code: "PV", name: "País Vasco", col: 3, row: 0, amount: 27647, teams: 14 },
  { code: "NA", name: "Navarra", col: 4, row: 0, amount: 8279, teams: 4 },
  { code: "CT", name: "Cataluña", col: 5, row: 0, amount: 47920, teams: 24 },
  { code: "CL", name: "Castilla y León", col: 2, row: 1, amount: 17366, teams: 9 },
  { code: "RI", name: "La Rioja", col: 3, row: 1, amount: 3151, teams: 2 },
  { code: "AR", name: "Aragón", col: 4, row: 1, amount: 12825, teams: 7 },
  { code: "EX", name: "Extremadura", col: 1, row: 2, amount: 11980, teams: 6 },
  { code: "MD", name: "Madrid", col: 2, row: 2, amount: 51793, teams: 27 },
  { code: "CM", name: "Castilla-La Mancha", col: 3, row: 2, amount: 14437, teams: 8 },
  { code: "VC", name: "C. Valenciana", col: 4, row: 2, amount: 33536, teams: 17 },
  { code: "IB", name: "Illes Balears", col: 6, row: 2, amount: 7686, teams: 4 },
  { code: "AN", name: "Andalucía", col: 2, row: 3, amount: 41961, teams: 22 },
  { code: "MU", name: "Región de Murcia", col: 4, row: 3, amount: 11853, teams: 6 },
  { code: "CN", name: "Canarias", col: 0, row: 4, amount: 14559, teams: 8 },
  { code: "CE", name: "Ceuta", col: 2, row: 4, amount: 1734, teams: 1 },
  { code: "ML", name: "Melilla", col: 3, row: 4, amount: 1469, teams: 1 },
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
