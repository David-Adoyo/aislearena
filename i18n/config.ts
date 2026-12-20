/**
 * Language configuration. English is the default and is served without a prefix
 * (e.g. /events); Kiswahili lives under a prefix (e.g. /sw/events).
 * Adding a language = add it here + add a dictionary in i18n/dictionaries.
 */
export const locales = ["en", "sw"] as const;
/** Languages the site used to offer; their old addresses redirect to English (see proxy.ts). */
export const retiredLocales = ["fr", "es", "pt", "ar"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export const localeMeta: Record<
  Locale,
  { name: string; english: string; dir: "ltr" | "rtl"; hreflang: string; ogLocale: string }
> = {
  en: { name: "English", english: "English", dir: "ltr", hreflang: "en", ogLocale: "en_GB" },
  sw: { name: "Kiswahili", english: "Swahili", dir: "ltr", hreflang: "sw", ogLocale: "sw_KE" },
};

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (locales as readonly string[]).includes(value);
}

/** Build a locale-aware internal path. `path` must start with "/". */
export function localePath(locale: Locale, path: string): string {
  const clean = path === "/" ? "" : path;
  if (locale === defaultLocale) return clean || "/";
  return `/${locale}${clean}`;
}

/** Strip a locale prefix from a pathname: "/sw/events" → "/events". */
export function stripLocale(pathname: string): { locale: Locale; path: string } {
  const seg = pathname.split("/")[1];
  if (isLocale(seg) && seg !== defaultLocale) {
    const rest = pathname.slice(seg.length + 1);
    return { locale: seg, path: rest || "/" };
  }
  return { locale: defaultLocale, path: pathname || "/" };
}
