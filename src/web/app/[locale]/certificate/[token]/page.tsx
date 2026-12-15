import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import PrintButton from "@/components/PrintButton";
import { getDb } from "@/server/db";
import { donorHistory, formatEuros } from "@/server/donations";
import { getCertificateByToken, getCertificateDonations, getDonor, getEntity } from "@/server/queries";

export const metadata = { robots: { index: false } };

export default async function CertificatePage({ params }: { params: Promise<{ locale: string; token: string }> }) {
  const { locale, token } = await params;
  setRequestLocale(locale);
  const cert = getCertificateByToken(token);
  if (!cert) notFound();
  const donor = getDonor(cert.donor_id);
  const entity = getEntity();
  if (!donor || !entity) notFound();
  const donations = getCertificateDonations(cert);
  const total = donations.reduce((s, d) => s + d.amount_cents, 0);
  const history = donorHistory(getDb(), donor.id);
  const t = await getTranslations("certificate");
  const td = await getTranslations("donate");
  const tc = await getTranslations("common");
  const fmtDate = (iso: string) => new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "Europe/Madrid" }).format(new Date(iso));
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";

  return (
    <>
      <p className="no-print actions">
        <PrintButton label={tc("print")} />
        <a className="btn cta" href={`/api/certificate/${token}/pdf`} download>{t("downloadPdf")}</a>
      </p>
      <article className="cert" aria-labelledby="cert-title">
        <h1 id="cert-title">{cert.kind === "ANNUAL" ? t("annualTitle") : t("title")}</h1>
        <dl>
          <dt>{t("number")}</dt>
          <dd>{cert.number}</dd>
          <dt>{t("issuedOn")}</dt>
          <dd>{fmtDate(cert.issued_at)}</dd>
        </dl>

        <h2>{t("entity")}</h2>
        <p>{entity.name}. {t("taxId")}: {entity.tax_id}. {entity.address}</p>

        <h2>{t("donor")}</h2>
        <p>{donor.full_name}. {t("taxId")}: {donor.tax_id}. {donor.address}</p>

        <p>
          {cert.kind === "ANNUAL"
            ? t("annualIntro", { entity: entity.name, entityTaxId: entity.tax_id, year: cert.year ?? "" })
            : t("intro", { entity: entity.name, entityTaxId: entity.tax_id })}
        </p>

        <div className="table-wrap">
          <table className="stack">
            <thead>
              <tr>
                <th scope="col">{t("date")}</th>
                <th scope="col">{t("amount")}</th>
                <th scope="col">{t("method")}</th>
              </tr>
            </thead>
            <tbody>
              {donations.map((d) => (
                <tr key={d.id}>
                  <td data-label={t("date")}>{fmtDate(d.donated_at)}</td>
                  <td data-label={t("amount")}>{formatEuros(d.amount_cents, locale)}</td>
                  <td data-label={t("method")}>{td(`methods.${d.method}`)}</td>
                </tr>
              ))}
            </tbody>
            {cert.kind === "ANNUAL" && (
              <tfoot>
                <tr>
                  <th scope="row">{t("total")}</th>
                  <td colSpan={2}><strong>{formatEuros(total, locale)}</strong></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        <h2>{t("historyTitle")}</h2>
        <div className="table-wrap">
          <table className="stack">
            <thead>
              <tr>
                <th scope="col">{t("date")}</th>
                <th scope="col">{t("reference")}</th>
                <th scope="col">{t("type")}</th>
                <th scope="col">{t("amount")}</th>
              </tr>
            </thead>
            <tbody>
              {history.rows.map((h) => (
                <tr key={h.reference}>
                  <td data-label={t("date")}>{fmtDate(h.donated_at)}</td>
                  <td data-label={t("reference")}>{h.reference}</td>
                  <td data-label={t("type")}>
                    {h.recurrence === "NONE" ? (
                      t("typeOnce")
                    ) : (
                      <span className="badge badge-teal">{t("typeTemporary")} ({td(`fields.${h.recurrence === "MONTHLY" ? "monthly" : h.recurrence === "QUARTERLY" ? "quarterly" : "yearly"}`)})</span>
                    )}
                  </td>
                  <td data-label={t("amount")}>{formatEuros(h.amount_cents, locale)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" colSpan={3}>{t("accumulated")}</th>
                <td><strong>{formatEuros(history.totalCents, locale)}</strong></td>
              </tr>
            </tfoot>
          </table>
        </div>

        <p>{t("text1")}</p>
        <p>{t("text2")}</p>
        <p className="small">
          {t("verifyWith")}: <strong>{cert.verify_code}</strong>. {t("verifyAt")} {site}/{locale}/verify
        </p>
        <p className="small">{t("demo")}</p>
      </article>
    </>
  );
}

