/**
 * Live layer of the demo. The static figures (content/impact.ts, content/global.ts) are the annual report
 * up to LIVE_SINCE. Every donation completed on this website from LIVE_SINCE is added on top, so the
 * thermometer, the counter and the charts move in real time without counting anything twice.
 */
import type { DonationPurpose } from "@/server/constants";

export const LIVE_SINCE = "2026-12-01T00:00:00.000Z";

/** Community goal shown in the thermometer (fictitious). */
export const CAMPAIGN = {
  id: "adapted-basketball-school",
  goalCents: 2_500_000,
  /** Raised before LIVE_SINCE (offline, events, companies). */
  baseCents: 1_947_350,
} as const;

export interface CampaignProgress {
  raisedCents: number;
  goalCents: number;
  /** 0-100, one decimal, capped at 100. */
  percent: number;
  remainingCents: number;
  reached: boolean;
}

export function campaignProgress(liveCents: number, campaign = CAMPAIGN): CampaignProgress {
  const raisedCents = campaign.baseCents + Math.max(0, liveCents);
  const percent = Math.min(100, Math.floor((raisedCents / campaign.goalCents) * 1000) / 10);
  return {
    raisedCents,
    goalCents: campaign.goalCents,
    percent,
    remainingCents: Math.max(0, campaign.goalCents - raisedCents),
    reached: raisedCents >= campaign.goalCents,
  };
}

/** Autonomous community (tile code of the transparency map) of each Modelo 182 province code. */
export const PROVINCE_TO_REGION: Record<string, string> = {
  "01": "PV", "02": "CM", "03": "VC", "04": "AN", "05": "CL", "06": "EX", "07": "IB", "08": "CT", "09": "CL",
  "10": "EX", "11": "AN", "12": "VC", "13": "CM", "14": "AN", "15": "GA", "16": "CM", "17": "CT", "18": "AN",
  "19": "CM", "20": "PV", "21": "AN", "22": "AR", "23": "AN", "24": "CL", "25": "CT", "26": "RI", "27": "GA",
  "28": "MD", "29": "AN", "30": "MU", "31": "NA", "32": "GA", "33": "AS", "34": "CL", "35": "CN", "36": "GA",
  "37": "CL", "38": "CN", "39": "CB", "40": "CL", "41": "AN", "42": "CL", "43": "CT", "44": "AR", "45": "CM",
  "46": "VC", "47": "CL", "48": "PV", "49": "CL", "50": "AR", "51": "CE", "52": "ML",
};

/**
 * What a donation pays for, as a translation key and a count for the "thank you" message.
 * Unit costs are demo figures.
 */
export const UNIT_COST_CENTS: Record<DonationPurpose, { key: string; cents: number }> = {
  GENERAL: { key: "trainingMonths", cents: 2500 },
  FEES: { key: "trainingMonths", cents: 2500 },
  EQUIPMENT: { key: "boots", cents: 3500 },
  TRAVEL: { key: "tripSeats", cents: 1200 },
  WORKSHOPS: { key: "workshopSessions", cents: 800 },
  PROSTHETICS: { key: "bladePercent", cents: 240000 },
};

export function impactEquivalent(amountCents: number, purpose: DonationPurpose): { key: string; count: number } {
  const unit = UNIT_COST_CENTS[purpose] ?? UNIT_COST_CENTS.GENERAL;
  if (unit.key === "bladePercent") {
    // Share of a running blade, at least 1 %.
    return { key: unit.key, count: Math.max(1, Math.min(100, Math.round((amountCents / unit.cents) * 100))) };
  }
  const count = Math.floor(amountCents / unit.cents);
  if (count >= 1) return { key: unit.key, count };
  return { key: "balls", count: Math.max(1, Math.floor(amountCents / 1000)) };
}
