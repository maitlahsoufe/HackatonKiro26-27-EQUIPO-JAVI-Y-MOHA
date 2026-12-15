import { getDb } from "@/server/db";
import { donorYearCsv, donorYearRows } from "@/server/exports";
import { getAdmin } from "@/server/session";

export const dynamic = "force-dynamic";

/** Donations grouped by NIF and fiscal year, as CSV for Excel. Admin session required. */
export async function GET(req: Request) {
  if (!(await getAdmin())) return new Response("Unauthorized", { status: 401 });
  const year = Number(new URL(req.url).searchParams.get("year"));
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return new Response("Invalid year", { status: 400 });
  const csv = donorYearCsv(donorYearRows(getDb(), year));
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="donantes-${year}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
