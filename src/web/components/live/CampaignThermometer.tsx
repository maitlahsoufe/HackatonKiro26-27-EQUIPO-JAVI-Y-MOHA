"use client";
import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { PublicStats } from "@/server/stats";
import AnimatedNumber from "./AnimatedNumber";
import { fireConfetti, motionAllowed } from "./confetti";
import { useLiveStats, useOnNewDonation } from "./store";

/**
 * Community goal thermometer. The bar grows smoothly when a donation is completed anywhere
 * (polling + BroadcastChannel) and celebrates with yellow sun sparkles.
 */
export default function CampaignThermometer({ initial, headingLevel = 2 }: { initial: PublicStats; headingLevel?: 2 | 3 }) {
  const t = useTranslations("campaign");
  const locale = useLocale();
  const { stats, bumpAt } = useLiveStats(initial);
  const c = stats.campaign;
  const box = useRef<HTMLDivElement>(null);
  const [glow, setGlow] = useState(false);
  // The bar starts empty and fills on mount (only when motion is allowed).
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  useOnNewDonation(() => {
    const r = box.current?.getBoundingClientRect();
    if (r && r.bottom > 0 && r.top < window.innerHeight) {
      fireConfetti({ x: r.left + (r.width * c.percent) / 100, y: r.top + r.height / 2 }, 70);
    }
    if (motionAllowed()) {
      setGlow(true);
      setTimeout(() => setGlow(false), 1600);
    }
  }, bumpAt);

  const eur = (cents: number) =>
    new Intl.NumberFormat(locale, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(cents / 100);
  const pct = (n: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(n);
  const H = headingLevel === 2 ? "h2" : "h3";
  const width = ready || !motionAllowed() ? c.percent : 0;

  return (
    <div className={`thermo${glow ? " is-glowing" : ""}`} ref={box}>
      <p className="thermo-kicker">{t("kicker")}</p>
      <H className="thermo-title">{t("title", { percent: pct(c.percent) })}</H>
      <div
        className="thermo-track"
        role="progressbar"
        aria-label={t("label")}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={c.percent}
        aria-valuetext={t("valueText", { raised: eur(c.raisedCents), goal: eur(c.goalCents), percent: pct(c.percent) })}
      >
        <div className="thermo-fill" style={{ width: `${width}%` }}>
          <span className="thermo-spark" aria-hidden="true" />
        </div>
        {[25, 50, 75].map((m) => (
          <span key={m} className="thermo-mark" style={{ left: `${m}%` }} aria-hidden="true" />
        ))}
      </div>
      <div className="thermo-figures">
        <p>
          <strong className="thermo-raised"><AnimatedNumber value={c.raisedCents} format={eur} /></strong>{" "}
          <span>{t("of", { goal: eur(c.goalCents) })}</span>
        </p>
        <p className="thermo-remaining">
          {c.reached ? t("reached") : t("remaining", { amount: eur(c.remainingCents) })}
        </p>
      </div>
      <p className="visually-hidden" role="status" aria-live="polite">
        {bumpAt ? t("updated", { percent: pct(c.percent) }) : ""}
      </p>
      <div className="actions">
        <Link className="btn cta" href={{ pathname: "/donate", query: { purpose: "PROSTHETICS", campaign: "1" } }}>
          {t("cta")}
        </Link>
        <Link className="btn secondary" href="/needs">{t("needsCta")}</Link>
      </div>
    </div>
  );
}
