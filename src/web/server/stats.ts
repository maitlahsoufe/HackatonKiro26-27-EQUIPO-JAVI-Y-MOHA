/**
 * Live, anonymous statistics of the donations completed on the website since LIVE_SINCE.
 * Nothing here identifies a donor: the public feed shows only province, amount, purpose and time.
 */
import type Database from "better-sqlite3";
import { CAMPAIGN, LIVE_SINCE, PROVINCE_TO_REGION, campaignProgress, type CampaignProgress } from "../content/campaign";
import { BY_PURPOSE, IMPACT_YEAR, MONTHLY, REGIONS, total } from "../content/impact";
import { COUNTRIES, sum } from "../content/global";
import type { DonationPurpose } from "./constants";

type Db = Database.Database;

export interface LiveRecent {
  provinceCode: string | null;
  amountCents: number;
  purpose: DonationPurpose;
  donatedAt: string;
}

export interface LiveStats {
  count: number;
  cents: number;
  byPurpose: Partial<Record<DonationPurpose, number>>;
  byRegion: Record<string, number>;
  /** Cents per month (0-11) of IMPACT_YEAR. */
  byMonth: number[];
  recent: LiveRecent[];
}

interface Row {
  amount_cents: number;
  purpose: DonationPurpose;
  donated_at: string;
  province_code: string | null;
}

export function liveStats(db: Db, since = LIVE_SINCE): LiveStats {
  const rows = db
    .prepare(
      `SELECT d.amount_cents, d.purpose, d.donated_at, o.province_code
       FROM donation d JOIN donor o ON o.id = d.donor_id
       WHERE d.status = 'COMPLETED' AND d.created_at >= ?
       ORDER BY d.donated_at DESC`,
    )
    .all(since) as Row[];
  const byPurpose: Partial<Record<DonationPurpose, number>> = {};
  const byRegion: Record<string, number> = {};
  const byMonth = Array.from({ length: 12 }, () => 0);
  for (const r of rows) {
    byPurpose[r.purpose] = (byPurpose[r.purpose] ?? 0) + r.amount_cents;
    const region = r.province_code ? PROVINCE_TO_REGION[r.province_code] : undefined;
    if (region) byRegion[region] = (byRegion[region] ?? 0) + r.amount_cents;
    const d = new Date(r.donated_at);
    if (d.getUTCFullYear() === IMPACT_YEAR) byMonth[d.getUTCMonth()] += r.amount_cents;
  }
  return {
    count: rows.length,
    cents: rows.reduce((s, r) => s + r.amount_cents, 0),
    byPurpose,
    byRegion,
    byMonth,
    recent: rows.slice(0, 6).map((r) => ({
      provinceCode: r.province_code,
      amountCents: r.amount_cents,
      purpose: r.purpose,
      donatedAt: r.donated_at,
    })),
  };
}

/** Public payload of /api/stats and of the live widgets. Amounts in cents. */
export interface PublicStats {
  campaign: CampaignProgress & { id: string };
  /** Everything raised since the first programme (annual reports + live). */
  totalRaisedCents: number;
  liveCount: number;
  liveCents: number;
  updatedAt: string;
}

/** Sum of every year of every country in the annual reports, in cents. */
export const REPORTED_TOTAL_CENTS = sum(COUNTRIES.map((c) => sum(c.funds))) * 100;

export function publicStats(live: Pick<LiveStats, "count" | "cents">, now = new Date()): PublicStats {
  return {
    campaign: { id: CAMPAIGN.id, ...campaignProgress(live.cents) },
    totalRaisedCents: REPORTED_TOTAL_CENTS + live.cents,
    liveCount: live.count,
    liveCents: live.cents,
    updatedAt: now.toISOString(),
  };
}

/** Annual report figures of IMPACT_YEAR plus the live donations, in euros (for the charts). */
export function mergedImpact(live: LiveStats) {
  const eur = (cents: number) => Math.round(cents / 100);
  const monthly = MONTHLY.map((v, i) => v + eur(live.byMonth[i]));
  const byPurpose = BY_PURPOSE.map((p) => ({ ...p, amount: p.amount + eur(live.byPurpose[p.purpose] ?? 0) }));
  const regions = REGIONS.map((r) => ({ ...r, amount: r.amount + eur(live.byRegion[r.code] ?? 0) }));
  return { monthly, byPurpose, regions, total: total(monthly), liveEuros: eur(live.cents) };
}
