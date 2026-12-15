import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { NEEDS, missing, progress, type Need } from "@/content/needs";

const ICON: Record<Need["kind"], string> = { DONATE: "€", VOLUNTEER: "🤝", MATERIAL: "⚽" };

/** Cards with progress bars; each one links to the right way of helping. */
export default async function NeedsBoard({ limit, headingLevel = 3 }: { limit?: number; headingLevel?: 2 | 3 }) {
  const t = await getTranslations("needs");
  const list = limit ? NEEDS.slice(0, limit) : NEEDS;
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <ul className="needs">
      {list.map((n) => {
        const left = missing(n);
        const pct = progress(n);
        const href =
          n.kind === "DONATE"
            ? { pathname: "/donate" as const, query: { purpose: n.purpose ?? "GENERAL", amount: String(Math.min(100, Math.max(10, n.unitEuros ?? 25))) } }
            : n.kind === "VOLUNTEER"
              ? { pathname: "/volunteer" as const }
              : { pathname: "/contact" as const };
        return (
          <li key={n.id} className={`need need-${n.kind.toLowerCase()}`}>
            <div className="need-top">
              <span className="need-icon" aria-hidden="true">{ICON[n.kind]}</span>
              <span className="need-type">{t(`kinds.${n.kind}`)}</span>
              {n.urgent && <span className="badge badge-amber">{t("urgent")}</span>}
            </div>
            <H className="need-title">{t(`items.${n.id}.title`, { count: left })}</H>
            <p className="need-place">{t(`items.${n.id}.place`)}</p>
            <div
              className="need-bar"
              role="progressbar"
              aria-label={t(`items.${n.id}.title`, { count: left })}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
              aria-valuetext={t("progressText", { have: n.have, goal: n.goal, pct })}
            >
              <span style={{ width: `${pct}%` }} />
            </div>
            <p className="need-progress">{t("progressText", { have: n.have, goal: n.goal, pct })}</p>
            <Link className={`btn ${n.kind === "DONATE" ? "cta" : "secondary"}`} href={href}>
              {t(`cta.${n.kind}`)}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
