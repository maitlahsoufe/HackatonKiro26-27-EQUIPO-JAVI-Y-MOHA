import { buildCertificatePdf } from "@/server/certificates/pdf";
import { getDb } from "@/server/db";
import { donorHistory } from "@/server/donations";
import { getCertificateByToken, getCertificateDonations, getDonor, getEntity } from "@/server/queries";

export const dynamic = "force-dynamic";

/** Corporate PDF of a certificate. The unguessable access token is the credential, as for the HTML page. */
export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const cert = /^[a-f0-9]{32}$/.test(token) ? getCertificateByToken(token) : undefined;
  const donor = cert ? getDonor(cert.donor_id) : undefined;
  const entity = getEntity();
  if (!cert || !donor || !entity) return new Response("Not found", { status: 404 });

  const certified = getCertificateDonations(cert);
  if (certified.length === 0) return new Response("Not found", { status: 404 });
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? new URL(req.url).origin;
  const bytes = await buildCertificatePdf({
    certificate: cert,
    entity,
    donor,
    certified,
    history: donorHistory(getDb(), donor.id),
    verifyUrl: `${origin}/es/verify`,
  });
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="certificado-${cert.number}.pdf"`,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
