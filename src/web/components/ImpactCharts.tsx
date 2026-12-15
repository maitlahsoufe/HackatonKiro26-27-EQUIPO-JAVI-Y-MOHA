"use client";

import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  CONTINENTS,
  COUNTRIES,
  YEARS,
  byContinent,
  fundsByYear,
  sum,
  type Continent,
} from "@/content/global";

type Tab = "funds" | "people" | "countries";
const TABS: Tab[] = ["funds", "people", "countries"];

/**
 * Interactive dashboard: funds raised per year, people helped per continent and a country ranking.
 * Every bar is a real button (keyboard and screen reader friendly) and each tab has a data table.
 */
export default function ImpactCharts() {
  const t = useTranslations("charts");
  const locale = useLocale();
  const id = useId();
  const [tab, setTab] = useState<Tab>("funds");
  const [continent, setContinent] = useState<Continent | "ALL">("ALL");
  const [year, setYear] = useState<number>(YEARS[YEARS.length - 1]);
  const [selectedContinent, setSelectedContinent] = useState<Continent>("EU");
  const [metric, setMetric] = useState<"people" | "funds">("people");
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const eur = (n: number) =>
    new Intl.NumberFormat(locale, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
  const num = (n: number) => new Intl.NumberFormat(locale).format(n);
  const pct = (n: number) => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 }).format(n);
  const countryName = useMemo(() => {
    const names = new Intl.DisplayNames([locale], { type: "region" });
    return (code: string) => names.of(code) ?? code;
  }, [locale]);

  const rows = continent === "ALL" ? COUNTRIES : COUNTRIES.filter((r) => r.continent === continent);
  const yearly = fundsByYear(rows);
  const maxYear = Math.max(...yearly);
  const yearIndex = YEARS.indexOf(year as (typeof YEARS)[number]);
  const prev = yearIndex > 0 ? yearly[yearIndex - 1] : null;
  const growth = prev ? yearly[yearIndex] / prev - 1 : null;

  const continents = byContinent();
  const totalPeople = sum(continents.map((c) => c.people));
  const totalFunds = sum(continents.map((c) => c.funds));
  const maxPeople = Math.max(...continents.map((c) => c.people));
  const selected = continents.find((c) => c.continent === selectedContinent) ?? continents[0];
  const selectedCountries = COUNTRIES.filter((r) => r.continent === selected.continent).sort(
    (a, b) => b.people - a.people,
  );

  const ranking = [...COUNTRIES]
    .map((r) => ({ ...r, value: metric === "people" ? r.people : r.funds[r.funds.length - 1] }))
    .sort((a, b) => b.value - a.value);
  const maxRank = ranking[0].value;

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const i = TABS.indexOf(tab);
    let next = i;
    if (e.key === "ArrowRight") next = (i + 1) % TABS.length;
    else if (e.key === "ArrowLeft") next = (i + TABS.length - 1) % TABS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = TABS.length - 1;
    else return;
    e.preventDefault();
    setTab(TABS[next]);
    tabRefs.current[TABS[next]]?.focus();
  };

  return (
    <div className="charts">
      <ul className="kpis" aria-label={t("kpiLabel")}>
        <li><span className="kpi-value">{eur(totalFunds)}</span><span className="kpi-label">{t("kpiFunds", { from: YEARS[0], to: YEARS[YEARS.length - 1] })}</span></li>
        <li><span className="kpi-value">{num(totalPeople)}</span><span className="kpi-label">{t("kpiPeople")}</span></li>
        <li><span className="kpi-value">{COUNTRIES.length}</span><span className="kpi-label">{t("kpiCountries")}</span></li>
        <li><span className="kpi-value">{CONTINENTS.length}</span><span className="kpi-label">{t("kpiContinents")}</span></li>
      </ul>

      <div role="tablist" aria-label={t("title")} className="chart-tabs">
        {TABS.map((k) => (
          <button
            key={k}
            ref={(el) => {
              tabRefs.current[k] = el;
            }}
            role="tab"
            type="button"
            id={`${id}-tab-${k}`}
            aria-selected={tab === k}
            aria-controls={`${id}-panel-${k}`}
            tabIndex={tab === k ? 0 : -1}
            className={`chart-tab${tab === k ? " is-active" : ""}`}
            onClick={() => setTab(k)}
            onKeyDown={onTabKey}
          >
            {t(`tabs.${k}`)}
          </button>
        ))}
      </div>

      {tab === "funds" && (
        <section role="tabpanel" id={`${id}-panel-funds`} aria-labelledby={`${id}-tab-funds`} className="panel chart-panel">
          <h2>{t("fundsTitle")}</h2>
          <div className="field chart-filter">
            <label htmlFor={`${id}-continent`}>{t("filterContinent")}</label>
            <select id={`${id}-continent`} value={continent} onChange={(e) => setContinent(e.target.value as Continent | "ALL")}>
              <option value="ALL">{t("allContinents")}</option>
              {CONTINENTS.map((c) => (
                <option key={c} value={c}>{t(`continents.${c}`)}</option>
              ))}
            </select>
          </div>
          <ul className="vbars" aria-label={t("fundsTitle")}>
            {YEARS.map((y, i) => (
              <li key={y}>
                <button
                  type="button"
                  className={`vbar${year === y ? " is-active" : ""}`}
                  aria-pressed={year === y}
                  aria-label={`${y}: ${eur(yearly[i])}`}
                  onClick={() => setYear(y)}
                  style={{ "--h": `${Math.max(6, (yearly[i] / maxYear) * 100)}%` } as React.CSSProperties}
                >
                  <span className="vbar-value" aria-hidden="true">{Math.round(yearly[i] / 1000)}k</span>
                  <span className="vbar-fill" aria-hidden="true" />
                </button>
                <span className="vbar-label" aria-hidden="true">{y}</span>
              </li>
            ))}
          </ul>
          <div className="chart-detail" role="status" aria-live="polite">
            <strong>{year}</strong>: {eur(yearly[yearIndex])}
            {growth !== null && (
              <span className={`badge ${growth >= 0 ? "badge-teal" : "badge-amber"}`}>
                {growth >= 0 ? "+" : ""}{pct(growth)} {t("vsPrevious")}
              </span>
            )}
            <span className="small"> · {pct(yearly[yearIndex] / sum(yearly))} {t("ofPeriod")}</span>
          </div>
          <details className="data-table">
            <summary>{t("showTable")}</summary>
            <div className="table-wrap">
              <table className="stack">
                <caption className="visually-hidden">{t("fundsTitle")}</caption>
                <thead>
                  <tr><th scope="col">{t("year")}</th><th scope="col">{t("funds")}</th></tr>
                </thead>
                <tbody>
                  {YEARS.map((y, i) => (
                    <tr key={y}><th scope="row" data-label={t("year")}>{y}</th><td data-label={t("funds")}>{eur(yearly[i])}</td></tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr><th scope="row">{t("total")}</th><td>{eur(sum(yearly))}</td></tr>
                </tfoot>
              </table>
            </div>
          </details>
        </section>
      )}

      {tab === "people" && (
        <section role="tabpanel" id={`${id}-panel-people`} aria-labelledby={`${id}-tab-people`} className="panel chart-panel">
          <h2>{t("peopleTitle")}</h2>
          <ul className="hbars" aria-label={t("peopleTitle")}>
            {continents.map((c) => (
              <li key={c.continent}>
                <button
                  type="button"
                  className={`hbar${selectedContinent === c.continent ? " is-active" : ""}`}
                  aria-pressed={selectedContinent === c.continent}
                  onClick={() => setSelectedContinent(c.continent)}
                  style={{ "--w": `${Math.max(4, (c.people / maxPeople) * 100)}%` } as React.CSSProperties}
                >
                  <span className="hbar-name">{t(`continents.${c.continent}`)}</span>
                  <span className="hbar-track" aria-hidden="true"><span className="hbar-fill" /></span>
                  <span className="hbar-value">{num(c.people)}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="chart-detail" role="status" aria-live="polite">
            <strong>{t(`continents.${selected.continent}`)}</strong>: {t("peopleDetail", {
              people: num(selected.people),
              share: pct(selected.people / totalPeople),
              countries: selected.countries,
              funds: eur(selected.funds),
            })}
            <ul className="chip-list">
              {selectedCountries.map((r) => (
                <li key={r.code}><span className="chip">{countryName(r.code)}: {num(r.people)}</span></li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {tab === "countries" && (
        <section role="tabpanel" id={`${id}-panel-countries`} aria-labelledby={`${id}-tab-countries`} className="panel chart-panel">
          <h2>{t("countriesTitle")}</h2>
          <div className="segmented small-seg" role="radiogroup" aria-label={t("metric")}>
            {(["people", "funds"] as const).map((m) => (
              <label key={m} className={`segment${metric === m ? " is-active" : ""}`}>
                <input type="radio" name={`${id}-metric`} value={m} checked={metric === m} onChange={() => setMetric(m)} />
                <span className="segment-title">{t(`metric_${m}`)}</span>
              </label>
            ))}
          </div>
          <ol className="hbars ranking" aria-label={t("countriesTitle")}>
            {ranking.map((r) => (
              <li key={r.code}>
                <div className="hbar static" style={{ "--w": `${Math.max(3, (r.value / maxRank) * 100)}%` } as React.CSSProperties}>
                  <span className="hbar-name">{countryName(r.code)}</span>
                  <span className="hbar-track" aria-hidden="true"><span className="hbar-fill" /></span>
                  <span className="hbar-value">{metric === "people" ? num(r.value) : eur(r.value)}</span>
                </div>
              </li>
            ))}
          </ol>
          <p className="small">{t("countriesNote", { year: YEARS[YEARS.length - 1] })}</p>
        </section>
      )}
    </div>
  );
}
