"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname } from "@/i18n/navigation";
import { LOCALES } from "@/i18n/region";

const NAMES: Record<string, string> = {
  es: "Español",
  ca: "Català",
  eu: "Euskara",
  gl: "Galego",
  en: "English",
};

export default function LanguageSwitcher() {
  const t = useTranslations("common");
  const locale = useLocale();
  // Path without the locale prefix, e.g. "/donate" for "/es/donate".
  const pathname = usePathname();

  return (
    <div className="lang">
      <label htmlFor="lang-select">{t("language")}</label>
      <select
        id="lang-select"
        value={locale}
        onChange={(e) => {
          const next = e.target.value;
          if (next === locale) return;
          // Remember the explicit choice so it wins over the region guess.
          document.cookie = `NEXT_LOCALE=${next}; path=/; max-age=31536000; SameSite=Lax`;
          // Full page load: every text, the <html lang> and the screen reader voice switch at once,
          // and the query string (e.g. ?year= in the admin panel) and the anchor are kept.
          const suffix = pathname === "/" ? "" : pathname;
          // A reload is wanted here (not a client transition): the whole page must be rebuilt in the new language.
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          window.location.assign(`/${next}${suffix}${window.location.search}${window.location.hash}`);
        }}
      >
        {LOCALES.map((l) => (
          <option key={l} value={l} lang={l}>
            {NAMES[l]}
          </option>
        ))}
      </select>
    </div>
  );
}
