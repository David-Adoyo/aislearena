import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, isLocale, retiredLocales } from "@/i18n/config";

/**
 * Locale routing + market detection.
 * - English is canonical without a prefix: "/events" is served from app/[lang] with lang=en.
 * - "/en/..." permanently redirects to the unprefixed URL (one canonical URL per page).
 * - Other languages keep their prefix ("/fr/events").
 * - The visitor's country comes from edge geolocation headers and is stored in a cookie
 *   used only for defaults (currency, nearby city). It never changes the URL, so
 *   crawlers always see the same content for the same address.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const first = pathname.split("/")[1];
  let response: NextResponse;

  // French, Spanish, Portuguese and Arabic were retired for the Kenya launch: send old links to English.
  if (first && (retiredLocales as readonly string[]).includes(first)) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(first.length + 1) || "/";
    return NextResponse.redirect(url, 301);
  }

  if (first === defaultLocale && !/(opengraph|twitter)-image/.test(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(defaultLocale.length + 1) || "/";
    return NextResponse.redirect(url, 308);
  }

  if (isLocale(first)) {
    response = NextResponse.next();
  } else {
    const url = request.nextUrl.clone();
    url.pathname = `/${defaultLocale}${pathname === "/" ? "" : pathname}`;
    url.search = search;
    response = NextResponse.rewrite(url);
  }

  if (!request.cookies.get("aa_country")) {
    const geo = request.headers.get("x-vercel-ip-country") ?? request.headers.get("cf-ipcountry");
    if (geo && /^[A-Z]{2}$/.test(geo)) {
      response.cookies.set("aa_country", geo, { path: "/", maxAge: 60 * 60 * 24 * 30, sameSite: "lax" });
    }
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/|api/|media/|apple-icon|.*\\.[a-zA-Z0-9]+$).*)"],
};
