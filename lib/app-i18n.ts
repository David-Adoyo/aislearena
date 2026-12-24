import { sw, swPatterns } from "@/i18n/app-sw";
import { isLocale, localePath, type Locale } from "@/i18n/config";

/**
 * Translation for signed-in screens (account, sign-in, checkout, payment).
 * Text is written in English in the code and looked up in the Kiswahili phrase book
 * (i18n/app-sw.ts); anything missing falls back to English. A unit test checks that every
 * T("…") used on these screens has a Kiswahili entry.
 */
export type T = ((s: string, vars?: Record<string, string | number>) => string) & {
  locale: Locale;
  /** Status label for a raw value such as "pending_payment". */
  status: (value: string) => string;
  /** A message shown after a form (exact phrase or a known pattern). */
  message: (msg: string) => string;
  /** Locale-aware internal link. */
  L: (path: string) => string;
};

const fill = (s: string, vars?: Record<string, string | number>) => (vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s);

export function translator(locale: Locale): T {
  const dict = locale === "sw" ? sw : null;
  const t = ((s: string, vars?: Record<string, string | number>) => fill(dict?.[s] ?? s, vars)) as T;
  t.locale = locale;
  t.status = (v) => t(v.replace(/_/g, " "));
  t.message = (msg) => {
    if (!dict) return msg;
    if (dict[msg]) return dict[msg];
    for (const [re, out] of swPatterns) {
      const m = msg.match(re);
      if (m) return out.replace(/\$(\d)/g, (_, i: string) => m[Number(i)] ?? "");
    }
    return msg;
  };
  t.L = (p) => localePath(locale, p);
  return t;
}

/** For a page: its locale from the route and a translator. */
export async function pageT(params: Promise<{ lang: string }>): Promise<T> {
  const { lang } = await params;
  return translator(isLocale(lang) ? lang : "en");
}

/** English pass-through, for screens shared with the English-only business portals. */
export const EN: T = translator("en");
