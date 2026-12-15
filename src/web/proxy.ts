import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { isLocale, localeFromRegion } from "./i18n/region";
import { routing } from "./i18n/routing";

const intl = createMiddleware(routing);

/** Country header set by the hosting platform or CDN. */
function countryOf(req: NextRequest): string | null {
  return (
    req.headers.get("x-vercel-ip-country") ??
    req.headers.get("cf-ipcountry") ??
    req.headers.get("cloudfront-viewer-country") ??
    null
  );
}

export default function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const first = pathname.split("/")[1];

  // Path already has a locale: let next-intl handle it.
  if (isLocale(first)) return intl(req);

  // First visit without a locale: user choice (cookie) wins, then the visitor's region.
  const cookie = req.cookies.get("NEXT_LOCALE")?.value;
  const locale = isLocale(cookie)
    ? cookie
    : localeFromRegion(countryOf(req), req.headers.get("accept-language"));

  const url = req.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  url.search = search;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
