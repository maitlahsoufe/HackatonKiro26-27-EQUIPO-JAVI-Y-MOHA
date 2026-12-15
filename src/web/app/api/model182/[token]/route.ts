import { getDb } from "@/server/db";
import { buildModel182, Model182Error } from "@/server/model182";
import { modelFileResponse } from "@/server/model182Response";

/**
 * Downloads the Modelo 182 file with the donor's own record for the year of a completed donation.
 * The unguessable public token of the donation is the credential.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const row = getDb()
    .prepare("SELECT donor_id, donated_at, status FROM donation WHERE public_token = ?")
    .get(token) as { donor_id: number; donated_at: string; status: string } | undefined;
  if (!row || row.status !== "COMPLETED") return new Response("Not found", { status: 404 });
  const year = Number(row.donated_at.slice(0, 4));
  try {
    return modelFileResponse(buildModel182(getDb(), year, { donorId: row.donor_id }), `donor`);
  } catch (e) {
    if (e instanceof Model182Error) return new Response("Entity data is incomplete", { status: 409 });
    throw e;
  }
}
