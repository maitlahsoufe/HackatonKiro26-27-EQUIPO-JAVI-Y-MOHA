import { getDb } from "@/server/db";
import { liveStats, publicStats } from "@/server/stats";

export const dynamic = "force-dynamic";

/** Anonymous live totals for the thermometer and counters. No personal data. */
export async function GET() {
  return Response.json(publicStats(liveStats(getDb())), {
    headers: { "Cache-Control": "no-store" },
  });
}
