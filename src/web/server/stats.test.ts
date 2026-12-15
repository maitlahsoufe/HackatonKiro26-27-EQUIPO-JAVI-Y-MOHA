import { beforeEach, describe, expect, it } from "vitest";
import type Database from "better-sqlite3";
import { campaignProgress, impactEquivalent, CAMPAIGN } from "../content/campaign";
import { MONTHLY, total } from "../content/impact";
import { createTestDb } from "./db";
import { completeDonation, createDonation, upsertDonor } from "./donations";
import { estimateDeduction } from "./model182";
import { liveStats, mergedImpact, publicStats, REPORTED_TOTAL_CENTS } from "./stats";

let db: Database.Database;
const person = {
  kind: "PERSON" as const, fullName: "Ana Prueba", givenName: "Ana", surname1: "Prueba", taxId: "12345678Z",
  email: "ana@example.org", address: "Calle Falsa 1", locale: "es", provinceCode: "50",
};
function donate(cents: number, iso: string, purpose: "EQUIPMENT" | "GENERAL" = "GENERAL", complete = true) {
  const donor = upsertDonor(db, person);
  const d = createDonation(db, { donorId: donor, amountCents: cents, method: "BIZUM", recurrence: "NONE", purpose }, new Date(iso));
  if (complete) completeDonation(db, d.reference, "t", new Date(iso));
}

beforeEach(() => {
  db = createTestDb();
});

describe("campaign", () => {
  it("adds live donations to the base and caps the percentage", () => {
    expect(campaignProgress(0).raisedCents).toBe(CAMPAIGN.baseCents);
    expect(campaignProgress(0).percent).toBe(77.8);
    expect(campaignProgress(10_000).percent).toBe(78.2);
    const done = campaignProgress(CAMPAIGN.goalCents);
    expect(done.percent).toBe(100);
    expect(done.reached).toBe(true);
    expect(done.remainingCents).toBe(0);
  });
});

describe("liveStats", () => {
  it("counts only completed donations made on the website since the live date", () => {
    donate(5000, "2026-11-20T10:00:00Z"); // before LIVE_SINCE
    donate(2500, "2026-12-03T10:00:00Z", "EQUIPMENT");
    donate(7000, "2026-12-04T10:00:00Z", "GENERAL", false); // pending
    const live = liveStats(db);
    expect(live.count).toBe(1);
    expect(live.cents).toBe(2500);
    expect(live.byPurpose.EQUIPMENT).toBe(2500);
    expect(live.byRegion.AR).toBe(2500); // Zaragoza -> Aragón
    expect(live.byMonth[11]).toBe(2500);
    expect(live.recent[0]).toEqual({ provinceCode: "50", amountCents: 2500, purpose: "EQUIPMENT", donatedAt: "2026-12-03T10:00:00.000Z" });
    expect(JSON.stringify(live)).not.toMatch(/Ana|12345678Z|example\.org/);
  });

  it("merges the live layer into the annual report figures", () => {
    donate(12300, "2026-12-05T10:00:00Z", "EQUIPMENT");
    const m = mergedImpact(liveStats(db));
    expect(m.total).toBe(total(MONTHLY) + 123);
    expect(m.monthly[11]).toBe(MONTHLY[11] + 123);
    expect(m.byPurpose.reduce((s, p) => s + p.amount, 0)).toBe(m.total);
    expect(m.regions.reduce((s, r) => s + r.amount, 0)).toBe(m.total);
  });

  it("exposes only anonymous totals", () => {
    const s = publicStats({ count: 2, cents: 4000 });
    expect(s.totalRaisedCents).toBe(REPORTED_TOTAL_CENTS + 4000);
    expect(s.campaign.raisedCents).toBe(CAMPAIGN.baseCents + 4000);
  });
});

describe("impactEquivalent", () => {
  it("translates the amount into what it pays for", () => {
    expect(impactEquivalent(2500, "GENERAL")).toEqual({ key: "trainingMonths", count: 1 });
    expect(impactEquivalent(10000, "EQUIPMENT")).toEqual({ key: "boots", count: 2 });
    expect(impactEquivalent(4800, "WORKSHOPS")).toEqual({ key: "workshopSessions", count: 6 });
    expect(impactEquivalent(24000, "PROSTHETICS")).toEqual({ key: "bladePercent", count: 10 });
    expect(impactEquivalent(1000, "GENERAL")).toEqual({ key: "balls", count: 1 });
  });
});

describe("estimateDeduction", () => {
  it("applies 80 % to the first 250 EUR and 40 % (45 % recurrent) to the rest for people", () => {
    expect(estimateDeduction("F", 10000, false)).toBe(8000);
    expect(estimateDeduction("F", 25000, false)).toBe(20000);
    expect(estimateDeduction("F", 35000, false)).toBe(24000);
    expect(estimateDeduction("F", 35000, true)).toBe(24500);
  });
  it("applies 40 % (50 % recurrent) to companies", () => {
    expect(estimateDeduction("J", 100000, false)).toBe(40000);
    expect(estimateDeduction("J", 100000, true)).toBe(50000);
  });
});
