import { getRequestConfig } from "next-intl/server";
import { DEFAULT_LOCALE, isLocale } from "./region";
import { routing } from "./routing";

type Messages = { [key: string]: unknown };

function isPlainObject(v: unknown): v is Messages {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Missing keys in a translation fall back to the default language. */
function merge(base: Messages, override: Messages): Messages {
  const out: Messages = { ...base };
  for (const [k, v] of Object.entries(override)) {
    out[k] = isPlainObject(v) && isPlainObject(base[k]) ? merge(base[k] as Messages, v) : v;
  }
  return out;
}

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = isLocale(requested) ? requested : routing.defaultLocale;
  const base = (await import(`../messages/${DEFAULT_LOCALE}.json`)).default as Messages;
  const messages =
    locale === DEFAULT_LOCALE ? base : merge(base, (await import(`../messages/${locale}.json`)).default as Messages);
  return { locale, messages };
});
