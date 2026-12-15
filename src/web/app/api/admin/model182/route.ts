import { getDb } from "@/server/db";
import { buildModel182, Model182Error } from "@/server/model182";
import { modelFileResponse } from "@/server/model182Response";
import { getAdmin } from "@/server/session";

/** Whole-entity Modelo 182 file for a fiscal year. Admin session required. */
export async function GET(req: Request) {
  if (!(await getAdmin())) return new Response("Unauthorized", { status: 401 });
  const year = Number(new URL(req.url).searchParams.get("year"));
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return new Response("Invalid year", { status: 400 });
  try {
    return modelFileResponse(buildModel182(getDb(), year), "entity");
  } catch (e) {
    if (e instanceof Model182Error) return new Response("Entity data is incomplete", { status: 409 });
    throw e;
  }
}
