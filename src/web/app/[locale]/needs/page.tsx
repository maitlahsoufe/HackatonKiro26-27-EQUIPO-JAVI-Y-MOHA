import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import NeedsBoard from "@/components/NeedsBoard";
import CampaignThermometer from "@/components/live/CampaignThermometer";
import { getDb } from "@/server/db";
import { liveStats, publicStats } from "@/server/stats";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "needs" });
  return { title: t("title") };
}

export default async function NeedsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("needs");
  const stats = publicStats(liveStats(getDb()));
  return (
    <>
      <h1>{t("title")}</h1>
      <p className="page-lead">{t("lead")}</p>
      <p className="demo-badge">{t("demo")}</p>
      <section className="panel" aria-label={t("campaignLabel")}>
        <CampaignThermometer initial={stats} />
      </section>
      <NeedsBoard headingLevel={2} />
    </>
  );
}
