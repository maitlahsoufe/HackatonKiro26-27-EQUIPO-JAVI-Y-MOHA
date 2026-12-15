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
  { code: "ES", continent: "EU", people: 4180, funds: [152000, 198000, 247000, 296000, total(MONTHLY)] },
  { code: "PT", continent: "EU", people: 520, funds: [21000, 28000, 34000, 41000, 49000] },
  { code: "FR", continent: "EU", people: 610, funds: [18000, 26000, 33000, 44000, 58000] },
  { code: "IT", continent: "EU", people: 290, funds: [9000, 13000, 17000, 21000, 26000] },
  { code: "MA", continent: "AF", people: 1260, funds: [14000, 19000, 25000, 33000, 41000] },
  { code: "SN", continent: "AF", people: 940, funds: [8000, 12000, 16000, 22000, 29000] },
  { code: "KE", continent: "AF", people: 1480, funds: [11000, 15000, 22000, 30000, 38000] },
  { code: "IN", continent: "AS", people: 2350, funds: [16000, 24000, 33000, 46000, 62000] },
  { code: "PH", continent: "AS", people: 870, funds: [6000, 9000, 13000, 18000, 24000] },
  { code: "AU", continent: "OC", people: 390, funds: [7000, 10000, 14000, 19000, 25000] },
  { code: "US", continent: "NA", people: 1120, funds: [19000, 27000, 38000, 52000, 71000] },
  { code: "MX", continent: "NA", people: 1730, funds: [12000, 17000, 24000, 33000, 45000] },
  { code: "BR", continent: "SA", people: 3050, funds: [23000, 34000, 47000, 63000, 84000] },
  { code: "CO", continent: "SA", people: 1190, funds: [8000, 12000, 18000, 25000, 34000] },
  { code: "AR", continent: "SA", people: 720, funds: [6000, 9000, 13000, 18000, 24000] },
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
