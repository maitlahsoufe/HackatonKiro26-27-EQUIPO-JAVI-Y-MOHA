import { defineRouting } from "next-intl/routing";
import { DEFAULT_LOCALE, LOCALES } from "./region";

export const routing = defineRouting({
  locales: [...LOCALES],
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: "always",
  localeDetection: false,
});
