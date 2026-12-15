import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import ImpactCharts from "@/components/ImpactCharts";
import { Link } from "@/i18n/navigation";
import { BY_PURPOSE, IMPACT_YEAR, MONTHLY, REGIONS, level, total } from "@/content/impact";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "impact" });
  return { title: t("title") };
}

export default async function ImpactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("impact");
  const p = await getTranslations("donate.purposes");

  const eur = (n: number) =>
    new Intl.NumberFormat(locale, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
  const pct = (n: number, d: number) => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(n / d);
  const monthName = (i: number, width: "narrow" | "long") =>
    new Intl.DateTimeFormat(locale, { month: width, timeZone: "UTC" }).format(new Date(Date.UTC(IMPACT_YEAR, i, 1)));

  const grandTotal = total(MONTHLY);
  const maxMonth = Math.max(...MONTHLY);
  const maxRegion = Math.max(...REGIONS.map((r) => r.amount));
  const teams = total(REGIONS.map((r) => r.teams));

  // Conic gradient of the donut chart: running total before each slice.
  const stops = BY_PURPOSE.map((s, i) => {
    const before = total(BY_PURPOSE.slice(0, i).map((x) => x.amount));
    return `${s.color} ${(before / grandTotal) * 100}% ${((before + s.amount) / grandTotal) * 100}%`;
  }).join(", ");

  return (
    <div className="impact-page">
      <h1>{t("title")}</h1>
      <p className="page-lead">{t("lead", { year: IMPACT_YEAR })}</p>

      <h2>{t("globalTitle")}</h2>
      <ImpactCharts />

      <h2>{t("spainTitle", { year: IMPACT_YEAR })}</h2>
      <ul className="kpis">
        <li><span className="kpi-value">{eur(grandTotal)}</span><span className="kpi-label">{t("kpiRaised")}</span></li>
        <li><span className="kpi-value">{teams}</span><span className="kpi-label">{t("kpiTeams")}</span></li>
        <li><span className="kpi-value">{REGIONS.length}</span><span className="kpi-label">{t("kpiRegions")}</span></li>
        <li><span className="kpi-value">{pct(grandTotal - (BY_PURPOSE.find((s) => s.purpose === "GENERAL")?.amount ?? 0), grandTotal)}</span><span className="kpi-label">{t("kpiDirect")}</span></li>
      </ul>

      <section aria-labelledby="monthly-h" className="panel">
        <h2 id="monthly-h">{t("monthlyTitle", { year: IMPACT_YEAR })}</h2>
        <ol className="bars" aria-label={t("monthlyTitle", { year: IMPACT_YEAR })}>
          {MONTHLY.map((v, i) => (
            <li key={i} style={{ "--h": `${Math.max(6, (v / maxMonth) * 100)}%` } as React.CSSProperties}>
              <span className="bar-value">{Math.round(v / 1000)}k</span>
              <span className="bar" aria-hidden="true" />
              <span className="bar-label" aria-hidden="true">{monthName(i, "narrow")}</span>
              <span className="visually-hidden">{monthName(i, "long")}: {eur(v)}</span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="purpose-h" className="panel">
        <h2 id="purpose-h">{t("purposeTitle")}</h2>
        <div className="donut-wrap">
          <div className="donut" style={{ background: `conic-gradient(${stops})` }} role="img" aria-label={t("purposeTitle")}>
            <span className="donut-hole"><strong>{eur(grandTotal)}</strong><small>{IMPACT_YEAR}</small></span>
          </div>
          <ul className="legend">
            {BY_PURPOSE.map((s) => (
              <li key={s.purpose}>
                <span className="swatch" style={{ background: s.color }} aria-hidden="true" />
                <span className="legend-name">{p(s.purpose)}</span>
                <span className="legend-value">{eur(s.amount)} · {pct(s.amount, grandTotal)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="map-h" className="panel">
        <h2 id="map-h">{t("mapTitle")}</h2>
        <p>{t("mapLead")}</p>
        <ul className="tilemap" aria-label={t("mapTitle")}>
          {REGIONS.map((r) => (
            <li
              key={r.code}
              className={`tile lvl-${level(r.amount, maxRegion)}`}
              style={{ gridColumn: r.col + 1, gridRow: r.row + 1 }}
            >
              <span className="tile-code" aria-hidden="true">{r.code}</span>
              <span className="tile-amount" aria-hidden="true">{Math.round(r.amount / 1000)}k</span>
              <span className="visually-hidden">{r.name}: {eur(r.amount)}, {t("teamsCount", { count: r.teams })}</span>
            </li>
          ))}
        </ul>
        <ul className="map-legend" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((l) => (
            <li key={l}><span className={`tile lvl-${l}`} /> {l === 0 ? t("legendLow") : l === 4 ? t("legendHigh") : ""}</li>
          ))}
        </ul>
        <details className="data-table">
          <summary>{t("showTable")}</summary>
          <div className="table-wrap">
            <table className="stack">
              <caption className="visually-hidden">{t("mapTitle")}</caption>
              <thead>
                <tr>
                  <th scope="col">{t("region")}</th>
                  <th scope="col">{t("funds")}</th>
                  <th scope="col">{t("teams")}</th>
                </tr>
              </thead>
              <tbody>
                {[...REGIONS].sort((a, b) => b.amount - a.amount).map((r) => (
                  <tr key={r.code}>
                    <th scope="row" data-label={t("region")}>{r.name}</th>
                    <td data-label={t("funds")}>{eur(r.amount)}</td>
                    <td data-label={t("teams")}>{r.teams}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>

      <p className="cta-row">
        <Link className="btn cta big" href="/donate">{t("cta")}</Link>
      </p>
    </div>
  );
}
