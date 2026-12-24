import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, isLocale, retiredLocales } from "@/i18n/config";

/**
 * Locale routing + market detection.
 * - English is canonical without a prefix: "/events" is served from app/[lang] with lang=en.
 * - "/en/..." permanently redirects to the unprefixed URL (one canonical URL per page).
 * - Other languages keep their prefix ("/sw/events").
 * - Signed-in screens (account, sign-in, checkout, payment) follow the visitor's chosen
 *   language even at unprefixed addresses, so forms that send people back to "/account/..."
 *   keep them in Kiswahili. The choice is remembered in the aa_lang cookie, set by visiting
 *   a prefixed page or by the language menu. These screens are never indexed, so this does
 *   not create duplicate pages for search engines.
 * - The visitor's country comes from edge geolocation headers and is stored in a cookie
 *   used only for defaults (currency, nearby city). It never changes the URL, so
 *   crawlers always see the same content for the same address.
 */
const LANG_COOKIE = "aa_lang";
/** Signed-in screens that follow the remembered language at unprefixed addresses. */
const APP_PATHS = /^\/(account|sign-in|checkout|pay)(\/|$)/;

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
    const r = NextResponse.redirect(url, 308);
    r.cookies.set(LANG_COOKIE, defaultLocale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
    return r;
  }

  if (isLocale(first)) {
    response = NextResponse.next();
    // Only a full page load changes the remembered language. Background data requests, such as
    // prefetches of linked pages, are not visits (Next hides their own markers from the proxy, so
    // use the browser's Sec-Fetch-Dest); the language switcher writes the cookie itself.
    const dest = request.headers.get("sec-fetch-dest");
    const background = dest !== null && dest !== "document";
    if (!background && request.cookies.get(LANG_COOKIE)?.value !== first) response.cookies.set(LANG_COOKIE, first, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  } else {
    const url = request.nextUrl.clone();
    const pref = request.cookies.get(LANG_COOKIE)?.value;
    const lang = pref && isLocale(pref) && APP_PATHS.test(pathname) ? pref : defaultLocale;
    url.pathname = `/${lang}${pathname === "/" ? "" : pathname}`;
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
