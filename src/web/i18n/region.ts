export const LOCALES = ["es", "ca", "eu", "gl", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "es";

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (LOCALES as readonly string[]).includes(value);
}

const ENGLISH = ["GB", "IE", "US", "CA", "AU", "NZ", "ZA", "IN", "SG", "MT"];
const SPANISH = [
  "MX", "AR", "CO", "CL", "PE", "VE", "EC", "UY", "PY", "BO", "CR", "PA",
  "GT", "HN", "SV", "NI", "DO", "CU", "PR", "GQ",
];

/** First supported language found in an Accept-Language header, by quality order. */
export function fromAcceptLanguage(header: string | null | undefined): Locale | null {
  if (!header) return null;
  const items = header
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      return { lang: tag.trim().toLowerCase().split("-")[0], q: q ? Number(q.split("=")[1]) : 1 };
    })
    .filter((i) => !Number.isNaN(i.q) && i.q > 0)
    .sort((a, b) => b.q - a.q);
  for (const { lang } of items) if (isLocale(lang)) return lang;
  return null;
}

/**
 * Chooses the interface language from the visitor's country and,
 * as support, the Accept-Language header. Falls back to Spanish.
 */
export function localeFromRegion(country: string | null | undefined, acceptLanguage?: string | null): Locale {
  const code = country?.trim().toUpperCase();
  const fromHeader = fromAcceptLanguage(acceptLanguage);

  if (code === "ES") {
    // Spain has several co-official languages that a country code cannot tell apart.
    return fromHeader === "ca" || fromHeader === "eu" || fromHeader === "gl" ? fromHeader : "es";
  }
  if (code === "AD") return "ca";
  if (code && SPANISH.includes(code)) return "es";
  if (code && ENGLISH.includes(code)) return "en";
  return fromHeader ?? DEFAULT_LOCALE;
}
