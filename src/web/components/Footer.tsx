import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import CookieSettingsButton from "./CookieSettingsButton";
import { LogoFull } from "./Logo";

export default function Footer() {
  const t = useTranslations("footer");
  const n = useTranslations("nav");
  const c = useTranslations("common");
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <LogoFull alt="Fair Play Kids" />
          <p>{t("tagline")}</p>
          <Link href="/donate" className="btn cta">
            {n("donate")}
          </Link>
        </div>
        <nav aria-label={t("navTitle")}>
          <h2 className="footer-title">{t("navTitle")}</h2>
          <ul className="footer-links">
            <li><Link href="/">{n("home")}</Link></li>
            <li><Link href="/projects">{n("projects")}</Link></li>
            <li><Link href="/workshops">{n("workshops")}</Link></li>
            <li><Link href="/centers">{n("centers")}</Link></li>
            <li><Link href="/scholarships">{n("scholarships")}</Link></li>
            <li><Link href="/stories">{n("stories")}</Link></li>
            <li><Link href="/impact">{n("impact")}</Link></li>
            <li><Link href="/foundations">{n("foundations")}</Link></li>
            <li><Link href="/donate">{n("donate")}</Link></li>
            <li><Link href="/volunteer">{n("volunteer")}</Link></li>
            <li><Link href="/contact">{n("contact")}</Link></li>
          </ul>
        </nav>
        <nav aria-label={t("legalTitle")}>
          <h2 className="footer-title">{t("legalTitle")}</h2>
          <ul className="footer-links">
            <li><Link href="/legal-notice">{t("legal")}</Link></li>
            <li><Link href="/privacy">{t("privacy")}</Link></li>
            <li><Link href="/cookies">{t("cookies")}</Link></li>
            <li><Link href="/rights">{t("rights")}</Link></li>
            <li><CookieSettingsButton label={t("cookieSettings")} /></li>
          </ul>
        </nav>
        <p className="small footer-demo">{c("demoNotice")}</p>
      </div>
    </footer>
  );
}
