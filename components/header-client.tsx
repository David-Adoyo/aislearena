"use client";
import { NavLabel } from "@/components/nav-label";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Globe, Menu, X } from "lucide-react";
import { localeMeta, localePath, locales, stripLocale, type Locale } from "@/i18n/config";
import { COUNTRY_COOKIE, readCookie, useCountry, writeCookie } from "@/lib/market-client";
import { cn } from "@/lib/cn";

type CountryOpt = { code: string; name: string; currency: string; region: string };
type RegionOpt = { id: string; name: string };
type Labels = { language: string; region: string; preferences: string; save: string; close: string; menu: string };

function useDialog(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const handler = () => onClose();
    d.addEventListener("close", handler);
    return () => d.removeEventListener("close", handler);
  }, [onClose]);
  return ref;
}

export function PreferencesButton({ locale, countries, regions, labels, compact }: { locale: Locale; countries: CountryOpt[]; regions: RegionOpt[]; labels: Labels; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const country = useCountry();
  const current = countries.find((c) => c.code === country);
  const ref = useDialog(open, () => setOpen(false));
  const router = useRouter();
  const pathname = usePathname();
  const [lang, setLang] = useState<Locale>(locale);
  const [ctry, setCtry] = useState<string>("");
  const titleId = useId();

  useEffect(() => {
    if (open) {
      setLang(locale);
      setCtry(readCookie(COUNTRY_COOKIE) ?? "");
    }
  }, [open, locale]);

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (ctry) {
      writeCookie(COUNTRY_COOKIE, ctry);
      window.dispatchEvent(new Event("aa:country"));
    }
    setOpen(false);
    if (lang !== locale) {
      // Remembered so signed-in screens (which use unprefixed addresses) follow the choice too.
      writeCookie("aa_lang", lang);
      const { path } = stripLocale(pathname);
      const target = localePath(lang, path);
      if (target === pathname) router.refresh();
      else router.push(target);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn("inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[0.82rem] text-navy/80 transition-colors hover:bg-mist hover:text-navy", compact && "px-2.5")}
        aria-haspopup="dialog"
      >
        <Globe className="h-4 w-4" aria-hidden />
        <span>{locale}</span>
        {current && <span className="opacity-70">· {current.currency}</span>}
        <span className="sr-only">{labels.preferences}</span>
      </button>
      <dialog ref={ref} aria-labelledby={titleId} className="m-auto w-[min(92vw,560px)] rounded-[var(--radius-xl)] bg-ivory p-0 text-charcoal shadow-2xl backdrop:bg-charcoal/50">
        <form onSubmit={save} className="p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <h2 id={titleId} className="display text-2xl">{labels.preferences}</h2>
            <button type="button" onClick={() => setOpen(false)} className="rounded-full p-2 hover:bg-champagne" aria-label={labels.close}>
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>
          <fieldset className="mt-6">
            <legend className="mb-3 text-sm font-semibold">{labels.language}</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {locales.map((l) => (
                <label key={l} className={cn("flex cursor-pointer items-center gap-2 rounded-[var(--radius-md)] border px-3 py-2.5 text-sm", lang === l ? "border-charcoal bg-champagne" : "hairline hover:border-ink-3")}>
                  <input type="radio" name="lang" value={l} checked={lang === l} onChange={() => setLang(l)} className="accent-charcoal" />
                  <span lang={l}>{localeMeta[l].name}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="mt-6">
            <label htmlFor={`${titleId}-c`} className="mb-2 block text-sm font-semibold">{labels.region}</label>
            <select id={`${titleId}-c`} value={ctry} onChange={(e) => setCtry(e.target.value)} className="h-12 w-full rounded-[var(--radius-md)] border hairline bg-white px-3 text-sm">
              <option value="">—</option>
              {regions.map((r) => (
                <optgroup key={r.id} label={r.name}>
                  {countries.filter((c) => c.region === r.id).map((c) => (
                    <option key={c.code} value={c.code}>{c.name} · {c.currency}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          <button type="submit" className="mt-8 inline-flex h-12 w-full items-center justify-center rounded-xl bg-charcoal font-semibold text-ivory hover:bg-navy-2">
            {labels.save}
          </button>
        </form>
      </dialog>
    </>
  );
}

export function MobileMenu({ links, secondary, labels, brand, children }: { links: { href: string; label: string }[]; secondary: { href: string; label: string }[]; labels: Labels; brand?: string; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const ref = useDialog(open, () => setOpen(false));
  useEffect(() => setOpen(false), [pathname]);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex h-10 items-center gap-4 rounded-[10px] bg-mist px-3.5 text-navy transition-colors hover:bg-mist-2" aria-label={labels.menu} aria-haspopup="dialog">
        {brand && <span className="hidden font-[family-name:var(--font-mono)] text-[0.74rem] uppercase tracking-[0.06em] sm:inline">{brand}</span>}
        <Menu className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden />
      </button>
      <dialog ref={ref} aria-label={labels.menu} className="m-0 ms-auto h-dvh max-h-dvh w-[min(92vw,480px)] rounded-s-[30px] bg-white p-0 text-navy backdrop:bg-navy/40">
        <div className="flex h-full flex-col p-6">
          <div className="flex justify-end">
            <button type="button" onClick={() => setOpen(false)} className="rounded-full p-2 hover:bg-mist" aria-label={labels.close}>
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>
          <nav className="mt-4 flex flex-col">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="display border-b border-navy/10 py-4 text-[2rem] hover:text-navy/60">
                <NavLabel label={l.label} />
              </Link>
            ))}
          </nav>
          <div className="mt-6 flex flex-col gap-3">
            {secondary.map((l) => (
              <Link key={l.href} href={l.href} className="dot-link !no-underline hover:!underline before:!h-2 before:!w-2">
                <NavLabel label={l.label} />
              </Link>
            ))}
          </div>
          <div className="mt-auto pt-6">{children}</div>
        </div>
      </dialog>
    </>
  );
}

/** Suggests (never forces) a language matching the browser, so crawlers and visitors keep the URL they asked for. */
export function LanguageSuggest({ locale, messages }: { locale: Locale; messages: Record<Locale, { prompt: string; yes: string; no: string }> }) {
  const [suggest, setSuggest] = useState<Locale | null>(null);
  const pathname = usePathname();
  useEffect(() => {
    if (readCookie("aa_lang_ack")) return;
    const pref = (navigator.languages ?? [navigator.language]).map((l) => l.slice(0, 2).toLowerCase());
    const match = pref.find((p) => (locales as readonly string[]).includes(p)) as Locale | undefined;
    if (match && match !== locale) setSuggest(match);
  }, [locale]);
  if (!suggest) return null;
  const m = messages[suggest];
  const dismiss = () => {
    writeCookie("aa_lang_ack", "1", 180);
    setSuggest(null);
  };
  return (
    <div role="region" aria-label={m.prompt} lang={suggest} dir={localeMeta[suggest].dir} className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-[min(32rem,calc(100vw-1.5rem))] flex-wrap items-center gap-3 rounded-[var(--radius-lg)] bg-charcoal px-4 py-3 text-sm text-ivory shadow-xl sm:inset-x-auto sm:end-4">
      <Globe className="h-4 w-4 text-gold" aria-hidden />
      <span className="min-w-0 flex-1 basis-[12rem]">{m.prompt}</span>
      <Link href={localePath(suggest, stripLocale(pathname).path)} onClick={dismiss} className="rounded-full bg-gold px-3 py-1.5 font-semibold text-charcoal">
        {m.yes}
      </Link>
      <button type="button" onClick={dismiss} className="rounded-full px-2 py-1.5 text-sand hover:text-ivory">
        {m.no}
      </button>
    </div>
  );
}
