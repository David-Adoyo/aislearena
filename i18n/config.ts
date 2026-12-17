/**
 * Language configuration. English is the default and is served without a prefix
 * (e.g. /events); other languages live under a prefix (e.g. /fr/events).
 * Adding a language = add it here + add a dictionary in i18n/dictionaries.
 */
export const locales = ["en", "fr", "es", "pt", "ar", "sw"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export const localeMeta: Record<
  Locale,
  { name: string; english: string; dir: "ltr" | "rtl"; hreflang: string; ogLocale: string }
> = {
  en: { name: "English", english: "English", dir: "ltr", hreflang: "en", ogLocale: "en_GB" },
  fr: { name: "Français", english: "French", dir: "ltr", hreflang: "fr", ogLocale: "fr_FR" },
  es: { name: "Español", english: "Spanish", dir: "ltr", hreflang: "es", ogLocale: "es_ES" },
  pt: { name: "Português", english: "Portuguese", dir: "ltr", hreflang: "pt", ogLocale: "pt_BR" },
  ar: { name: "العربية", english: "Arabic", dir: "rtl", hreflang: "ar", ogLocale: "ar_AE" },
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

/** Strip a locale prefix from a pathname: "/fr/events" → "/events". */
export function stripLocale(pathname: string): { locale: Locale; path: string } {
  const seg = pathname.split("/")[1];
  if (isLocale(seg) && seg !== defaultLocale) {
    const rest = pathname.slice(seg.length + 1);
    return { locale: seg, path: rest || "/" };
  }
  return { locale: defaultLocale, path: pathname || "/" };
}
