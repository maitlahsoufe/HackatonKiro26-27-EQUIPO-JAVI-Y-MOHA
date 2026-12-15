import { getDb } from "@/server/db";
import { getAdmin } from "@/server/session";
import { readUpload } from "@/server/uploads";

export const dynamic = "force-dynamic";

/** A volunteer's attached certificate. Admin session required; never served from a public folder. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getAdmin())) return new Response("Unauthorized", { status: 401 });
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return new Response("Not found", { status: 404 });
  const doc = getDb()
    .prepare("SELECT original_name, mime, stored_name FROM volunteer_document WHERE id = ?")
    .get(id) as { original_name: string; mime: string; stored_name: string } | undefined;
  const bytes = doc ? readUpload(doc.stored_name) : null;
  if (!doc || !bytes) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": doc.mime,
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(doc.original_name)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    },
  });
}
