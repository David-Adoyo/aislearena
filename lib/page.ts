import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isLocale, localePath, type Locale } from "@/i18n/config";

/** Resolve the [lang] param for a page: locale, dictionary and a path helper. */
export async function resolveLocale(params: Promise<{ lang: string }>) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  return { locale, t: getDictionary(locale), L: (p: string) => localePath(locale, p) };
}
