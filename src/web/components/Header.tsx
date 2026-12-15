import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import LanguageSwitcher from "./LanguageSwitcher";
import { LogoMark } from "./Logo";
import NavLink from "./NavLink";

export default function Header() {
  const t = useTranslations("nav");
  // Workshops and foundations stay one click away in the footer and on the home page.
  const items = [
    ["/", t("home")],
    ["/projects", t("projects")],
    ["/centers", t("centers")],
    ["/scholarships", t("scholarships")],
    ["/stories", t("stories")],
    ["/impact", t("impact")],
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
