import { getTranslations, setRequestLocale } from "next-intl/server";
import { formatEuros } from "@/server/donations";
import { getCertificateByCode, getCertificateDonations, getDonor } from "@/server/queries";
import { maskTaxId } from "@/server/validation/taxId";

export default async function VerifyPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ code?: string }>;
}) {
  const { locale } = await params;
  const { code } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("verify");

  let result: React.ReactNode = null;
  if (code) {
    const cert = getCertificateByCode(code.slice(0, 20));
    if (!cert) {
      result = <p className="alert" role="alert">{t("invalid")}</p>;
    } else {
      const donor = getDonor(cert.donor_id);
      const total = getCertificateDonations(cert).reduce((s, d) => s + d.amount_cents, 0);
      const date = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "Europe/Madrid" }).format(new Date(cert.issued_at));
      result = (
        <div className="success" role="status">
          <p><strong>{t("valid")}</strong></p>
          <p>
            {t("data", {
              number: cert.number,
              date,
              taxId: donor ? maskTaxId(donor.tax_id) : "",
              amount: formatEuros(total, locale),
            })}
          </p>
        </div>
      );
    }
  }

  return (
    <>
      <h1>{t("title")}</h1>
      <p>{t("lead")}</p>
      <form method="get">
        <div className="field">
          <label htmlFor="code">{t("code")}</label>
          <input id="code" name="code" type="text" required maxLength={20} defaultValue={code} autoComplete="off" />
        </div>
        <button className="btn" type="submit">{t("check")}</button>
      </form>
      <div style={{ marginTop: "1.5rem" }}>{result}</div>
    </>
  );
}
