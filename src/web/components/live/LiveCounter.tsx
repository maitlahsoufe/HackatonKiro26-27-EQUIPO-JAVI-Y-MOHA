"use client";
import { useLocale, useTranslations } from "next-intl";
import type { PublicStats } from "@/server/stats";
import AnimatedNumber from "./AnimatedNumber";
import { useLiveStats } from "./store";

/** Global "raised so far" counter that rises live. */
export default function LiveCounter({ initial, tone = "dark" }: { initial: PublicStats; tone?: "dark" | "light" }) {
  const t = useTranslations("campaign");
  const locale = useLocale();
  const { stats } = useLiveStats(initial);
  const eur = (cents: number) =>
    new Intl.NumberFormat(locale, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(cents / 100);
  return (
    <p className={`live-counter ${tone}`}>
      <span className="live-dot" aria-hidden="true" />
      <span className="live-label">{t("counterLabel")}</span>
      <strong className="live-value"><AnimatedNumber value={stats.totalRaisedCents} format={eur} /></strong>
      <span className="live-sub">{t("counterSub", { count: stats.liveCount })}</span>
    </p>
  );
}
