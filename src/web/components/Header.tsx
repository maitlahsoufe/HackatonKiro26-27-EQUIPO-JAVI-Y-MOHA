import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import LanguageSwitcher from "./LanguageSwitcher";
import { LogoMark } from "./Logo";
import NavLink from "./NavLink";

export default function Header() {
  const t = useTranslations("nav");
  const items = [
    ["/", t("home")],
    ["/projects", t("projects")],
    ["/workshops", t("workshops")],
    ["/impact", t("impact")],
    ["/foundations", t("foundations")],
    ["/volunteer", t("volunteer")],
    ["/contact", t("contact")],
  ] as const;
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link href="/" className="brand">
          <LogoMark />
          <span>
            Fair Play <strong>Kids</strong>
          </span>
        </Link>
        <nav aria-label={t("menu")} className="main-nav">
          <ul className="nav-list">
            {items.map(([href, label]) => (
              <li key={href}>
                <NavLink href={href}>{label}</NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="header-actions">
          <LanguageSwitcher />
          <Link href="/donate" className="btn cta small-btn">
            {t("donate")}
          </Link>
        </div>
      </div>
    </header>
  );
}
