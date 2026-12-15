/**
 * Needs board (fictitious neighbourhoods and figures). Texts live in messages/<locale>.json under
 * "needs.items.<id>"; this file holds the numbers and how to help, so every language shows the same data.
 */
import type { DonationPurpose } from "@/server/constants";

export type NeedKind = "DONATE" | "VOLUNTEER" | "MATERIAL";

export interface Need {
  id: string;
  kind: NeedKind;
  /** Units already covered and units needed. */
  have: number;
  goal: number;
  /** Suggested amount per unit for DONATE needs, in euros. */
  unitEuros?: number;
  purpose?: DonationPurpose;
  urgent?: boolean;
}

export const NEEDS: readonly Need[] = [
  { id: "boots-delicias", kind: "DONATE", have: 14, goal: 22, unitEuros: 35, purpose: "EQUIPMENT", urgent: true },
  { id: "coaches-fuentes", kind: "VOLUNTEER", have: 2, goal: 5 },
  { id: "blade-oliver", kind: "DONATE", have: 1730, goal: 2400, unitEuros: 50, purpose: "PROSTHETICS" },
  { id: "bus-torrero", kind: "DONATE", have: 9, goal: 16, unitEuros: 12, purpose: "TRAVEL" },
  { id: "balls-actur", kind: "MATERIAL", have: 11, goal: 30 },
  { id: "chairs-valdefierro", kind: "DONATE", have: 2, goal: 4, unitEuros: 25, purpose: "PROSTHETICS", urgent: true },
  { id: "licences-sanjose", kind: "DONATE", have: 31, goal: 40, unitEuros: 25, purpose: "FEES" },
  { id: "physio-almozara", kind: "VOLUNTEER", have: 0, goal: 1 },
  { id: "kits-picarral", kind: "MATERIAL", have: 18, goal: 24 },
];

export const missing = (n: Need) => Math.max(0, n.goal - n.have);
export const progress = (n: Need) => Math.min(100, Math.round((n.have / n.goal) * 100));
