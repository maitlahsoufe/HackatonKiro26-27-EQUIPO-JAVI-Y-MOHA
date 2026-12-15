import { headers } from "next/headers";

/**
 * Public origin of the site for links printed in documents (QR, PDF).
 * NEXT_PUBLIC_SITE_URL wins; otherwise the request host is used (local demo, LAN, tunnel).
 */
export async function siteOrigin(): Promise<string> {
  const fixed = process.env.NEXT_PUBLIC_SITE_URL;
  if (fixed) return fixed.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}

export function originFromRequest(req: Request): string {
  const fixed = process.env.NEXT_PUBLIC_SITE_URL;
  if (fixed) return fixed.replace(/\/$/, "");
  return new URL(req.url).origin;
}
