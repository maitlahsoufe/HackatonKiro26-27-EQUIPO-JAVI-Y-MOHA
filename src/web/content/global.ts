/**
 * Figures of the global dashboard. Every total is derived from the country rows, so the charts,
 * the KPIs and the tables can never disagree with each other. Spain's 2026 figure is the same
 * one shown on the transparency page (see content/impact.ts).
 */
import { MONTHLY, total } from "./impact";

export const CONTINENTS = ["EU", "AF", "AS", "OC", "NA", "SA"] as const;
export type Continent = (typeof CONTINENTS)[number];

export const YEARS = [2022, 2023, 2024, 2025, 2026] as const;

export interface CountryRow {
  /** ISO 3166-1 alpha-2 code. The localized name comes from Intl.DisplayNames. */
  code: string;
  continent: Continent;
  /** Children and young people helped since the first programme. */
  people: number;
  /** Euros received in each of YEARS. */
  funds: readonly number[];
}

export const COUNTRIES: readonly CountryRow[] = [
  { code: "ES", continent: "EU", people: 4183, funds: [151991, 198054, 246653, 295769, total(MONTHLY)] },
  { code: "PT", continent: "EU", people: 524, funds: [20948, 28005, 33620, 41340, 49080] },
  { code: "FR", continent: "EU", people: 614, funds: [17919, 25805, 33253, 44141, 57618] },
  { code: "IT", continent: "EU", people: 293, funds: [8998, 12761, 17154, 20692, 26054] },
  { code: "MA", continent: "AF", people: 1262, funds: [13988, 18708, 24595, 33395, 41422] },
  { code: "SN", continent: "AF", people: 941, funds: [7658, 11949, 16410, 21720, 28927] },
  { code: "KE", continent: "AF", people: 1480, funds: [11045, 15154, 21802, 29703, 38437] },
  { code: "IN", continent: "AS", people: 2346, funds: [15951, 23759, 33042, 45847, 61688] },
  { code: "PH", continent: "AS", people: 868, funds: [6245, 8866, 12865, 17621, 24383] },
  { code: "AU", continent: "OC", people: 389, funds: [6764, 10345, 13973, 18762, 25092] },
  { code: "US", continent: "NA", people: 1117, funds: [18911, 27233, 38137, 51672, 70751] },
  { code: "MX", continent: "NA", people: 1729, funds: [11955, 16631, 23592, 32921, 45162] },
  { code: "BR", continent: "SA", people: 3052, funds: [23132, 34409, 46842, 62944, 83996] },
  { code: "CO", continent: "SA", people: 1192, funds: [7944, 12304, 17955, 24945, 33787] },
  { code: "AR", continent: "SA", people: 718, funds: [5763, 9218, 12668, 17793, 24239] },
];

export const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

export function fundsByYear(rows: readonly CountryRow[] = COUNTRIES): number[] {
  return YEARS.map((_, i) => sum(rows.map((r) => r.funds[i])));
}

export interface ContinentTotals {
  continent: Continent;
  people: number;
  funds: number;
  countries: number;
}

export function byContinent(rows: readonly CountryRow[] = COUNTRIES): ContinentTotals[] {
  return CONTINENTS.map((continent) => {
    const list = rows.filter((r) => r.continent === continent);
    return {
      continent,
      people: sum(list.map((r) => r.people)),
      funds: sum(list.map((r) => sum(r.funds))),
      countries: list.length,
    };
  });
}
