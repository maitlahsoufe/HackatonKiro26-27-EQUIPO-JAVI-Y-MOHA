import type { Model182Result } from "./model182";

/** Plain-text download. The AEAT files use ISO-8859-1 (Latin 1), so Ñ and Ç are encoded as one byte. */
export function modelFileResponse(result: Model182Result, scope: "donor" | "entity"): Response {
  const body = Buffer.from(result.content, "latin1");
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=iso-8859-1",
      "Content-Disposition": `attachment; filename="modelo182_${result.year}_${scope}.txt"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
