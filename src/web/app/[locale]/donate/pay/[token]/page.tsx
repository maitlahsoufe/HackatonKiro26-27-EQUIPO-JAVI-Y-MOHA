import { notFound, redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { simulatePayment } from "@/app/actions/public";
import { formatEuros } from "@/server/donations";
import { getDonationByToken } from "@/server/queries";

export default async function MockPayPage({ params }: { params: Promise<{ locale: string; token: string }> }) {
  const { locale, token } = await params;
  setRequestLocale(locale);
  const donation = getDonationByToken(token);
  if (!donation) notFound();
  if (donation.status !== "PENDING") redirect(`/${locale}/donate/status/${token}`);
  const t = await getTranslations("donate");

  return (
    <>
      <h1>{t("pay.title")}</h1>
      <p className="alert" role="note">{t("pay.demo")}</p>
      <p>
        {t("pay.summary", {
          reference: donation.reference,
          amount: formatEuros(donation.amount_cents, locale),
          method: t(`methods.${donation.method}`),
        })}
      </p>
      <form action={simulatePayment}>
        <input type="hidden" name="token" value={token} />
        <input type="hidden" name="locale" value={locale} />
        <div className="actions">
          <button className="btn" type="submit" name="outcome" value="success">{t("pay.success")}</button>
          <button className="btn danger" type="submit" name="outcome" value="fail">{t("pay.fail")}</button>
        </div>
      </form>
    </>
  );
}
