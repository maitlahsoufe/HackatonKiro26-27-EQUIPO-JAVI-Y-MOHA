import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { cancelSubscriptionAction } from "@/app/actions/public";
import { formatEuros, nextChargeDate } from "@/server/donations";
import { getDb } from "@/server/db";
import { buildModel182, Model182Error, type Model182Result } from "@/server/model182";
import { PROVINCES } from "@/server/provinces";
import { getDonationByToken, getEntity } from "@/server/queries";

export const metadata = { robots: { index: false } };

export default async function DonationStatusPage({ params }: { params: Promise<{ locale: string; token: string }> }) {
  const { locale, token } = await params;
  setRequestLocale(locale);
  const donation = getDonationByToken(token);
  if (!donation) notFound();
  const entity = getEntity();
  const t = await getTranslations("donate");
  const m = await getTranslations("donate.model182");
  let model: Model182Result | null = null;
  if (donation.status === "COMPLETED") {
    try {
      model = buildModel182(getDb(), Number(donation.donated_at.slice(0, 4)), { donorId: donation.donor_id });
    } catch (e) {
      if (!(e instanceof Model182Error)) throw e;
    }
  }
  const nextCharge = nextChargeDate(donation.donated_at, donation.recurrence);
  const freq = (r: string) => (r === "MONTHLY" ? "monthly" : r === "QUARTERLY" ? "quarterly" : "yearly");
  const line = model?.lines[0];
  const provinceName = (code: string) => PROVINCES.find((p) => p.code === code)?.name ?? code;

  return (
    <>
      <h1>{t("status.title")}</h1>

      <div className={donation.status === "FAILED" ? "alert" : "success"} role="status">
        {donation.status === "COMPLETED" && t("status.thanksCompleted")}
        {donation.status === "FAILED" && t("status.thanksFailed")}
        {donation.status === "PENDING" && t(`status.PENDING`)}
        {donation.status === "REFUNDED" && t(`status.REFUNDED`)}
      </div>

      <dl>
        <dt>{t("status.reference")}</dt>
        <dd>{donation.reference}</dd>
        <dt>{t("status.amount")}</dt>
        <dd>{formatEuros(donation.amount_cents, locale)}</dd>
        <dt>{t("status.method")}</dt>
        <dd>{t(`methods.${donation.method}`)}</dd>
        <dt>{t("status.purpose")}</dt>
        <dd>{t(`purposes.${donation.purpose}` as "purposes.GENERAL")}</dd>
      </dl>

      {donation.method === "TRANSFER" && donation.status === "PENDING" && entity && (
        <section aria-labelledby="transfer-title">
          <h2 id="transfer-title">{t("status.transferTitle")}</h2>
          <p>{t("status.transferIntro")}</p>
          <dl>
            <dt>{t("status.beneficiary")}</dt>
            <dd>{entity.name}</dd>
            <dt>{t("status.iban")}</dt>
            <dd><code>{entity.iban.replace(/(.{4})/g, "$1 ").trim()}</code></dd>
            <dt>{t("status.concept")}</dt>
            <dd><code>{donation.reference}</code></dd>
          </dl>
        </section>
      )}

      {donation.recurrence !== "NONE" && donation.status === "COMPLETED" && (
        <section aria-labelledby="sub-title" className="subscription-box">
          <h2 id="sub-title">{t("subscription.title")}</h2>
          <p>
            <span className={`badge ${donation.subscription_status === "ACTIVE" ? "badge-teal" : "badge-amber"}`}>
              {t(`subscription.${donation.subscription_status ?? "ACTIVE"}` as "subscription.ACTIVE")}
            </span>{" "}
            {t(`fields.${freq(donation.recurrence)}` as "fields.monthly")}
          </p>
          {donation.subscription_status === "ACTIVE" && nextCharge && (
            <p>{t("subscription.next", { date: new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "Europe/Madrid" }).format(nextCharge) })}</p>
          )}
          {donation.subscription_status === "CANCELLED" && donation.cancelled_at && (
            <p>{t("subscription.cancelledOn", { date: new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "Europe/Madrid" }).format(new Date(donation.cancelled_at)) })}</p>
          )}
          {donation.subscription_status === "ACTIVE" && (
            <form action={cancelSubscriptionAction}>
              <input type="hidden" name="token" value={token} />
              <input type="hidden" name="locale" value={locale} />
              <p className="hint">{t("subscription.cancelHelp")}</p>
              <button className="btn danger" type="submit">{t("subscription.cancel")}</button>
            </form>
          )}
        </section>
      )}

      {donation.status === "COMPLETED" && donation.certificate_token && (
        <p className="actions">
          <Link className="btn" href={`/certificate/${donation.certificate_token}`}>{t("status.certificate")}</Link>
          <a className="btn cta" href={`/api/certificate/${donation.certificate_token}/pdf`} download>{t("status.certificatePdf")}</a>
        </p>
      )}
      {model && line && (
        <section aria-labelledby="m182-title" className="m182">
          <h2 id="m182-title">{m("title")}</h2>
          <p>{m("intro", { year: model.year })}</p>
          <div className="table-wrap">
            <table className="stack">
              <caption className="visually-hidden">{m("title")}</caption>
              <thead>
                <tr>
                  <th scope="col">{m("year")}</th>
                  <th scope="col">{m("taxId")}</th>
                  <th scope="col">{m("name")}</th>
                  <th scope="col">{m("province")}</th>
                  <th scope="col">{m("key")}</th>
                  <th scope="col">{m("percentage")}</th>
                  <th scope="col">{m("amount")}</th>
                  <th scope="col">{m("nature")}</th>
                  <th scope="col">{m("recurrence")}</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td data-label={m("year")}>{model.year}</td>
                  <td data-label={m("taxId")}>{line.taxId}</td>
                  <td data-label={m("name")}>{line.name.toUpperCase()}</td>
                  <td data-label={m("province")}>{provinceName(line.provinceCode)} ({line.provinceCode})</td>
                  <td data-label={m("key")}>{line.key}</td>
                  <td data-label={m("percentage")}>{line.percentage} %</td>
                  <td data-label={m("amount")}>{formatEuros(line.amountCents, locale)}</td>
                  <td data-label={m("nature")}>{m(`natures.${line.nature}`)}</td>
                  <td data-label={m("recurrence")}>{m(`recurrences.${line.recurrence}`)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          {model.warnings.length > 0 && <p className="hint">{m("incomplete")}</p>}
          <p>
            <a className="btn" href={`/api/model182/${token}`} download>{m("download")}</a>
          </p>
          <p className="small">{m("note")}</p>
        </section>
      )}
      {donation.status === "PENDING" && <p>{t("status.certificateLater")}</p>}
      {donation.status === "FAILED" && (
        <p><Link className="btn" href="/donate">{t("status.retry")}</Link></p>
      )}
    </>
  );
}
