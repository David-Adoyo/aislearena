import Link from "next/link";
import { cities, countries, regions } from "@/config/markets";
import { localeMeta, localePath, locales, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { site } from "@/config/site";
import { Search, UserRound } from "lucide-react";
import { LogoBlock, Wordmark } from "./brand";
import { TopRibbon, HeaderShell } from "./chrome-client";
import { LanguageSuggest, MobileMenu, PreferencesButton } from "./header-client";
import { Container, buttonClass } from "./ui";
import { NewsletterForm } from "./forms";

const suggestMessages: Record<Locale, { prompt: string; yes: string; no: string }> = {
  en: { prompt: "View Aisle & Arena in English?", yes: "English", no: "No thanks" },
  fr: { prompt: "Voir Aisle & Arena en français ?", yes: "Français", no: "Non merci" },
  es: { prompt: "¿Ver Aisle & Arena en español?", yes: "Español", no: "No, gracias" },
  pt: { prompt: "Ver o Aisle & Arena em português?", yes: "Português", no: "Não, obrigado" },
  ar: { prompt: "عرض Aisle & Arena باللغة العربية؟", yes: "العربية", no: "لا، شكرًا" },
  sw: { prompt: "Tazama Aisle & Arena kwa Kiswahili?", yes: "Kiswahili", no: "Hapana, asante" },
};

function prefsProps(locale: Locale, t: Dictionary) {
  return {
    locale,
    countries: countries.map((c) => ({ code: c.code, name: c.name, currency: c.currency, region: c.region })),
    regions: regions.map((r) => ({ id: r.id, name: t.regions[r.id] })),
    labels: { language: t.nav.language, region: t.nav.region, preferences: t.nav.preferences, save: t.nav.save, close: t.nav.close, menu: t.nav.menu },
  };
}

export function SiteHeader({ locale, t }: { locale: Locale; t: Dictionary }) {
  const L = (p: string) => localePath(locale, p);
  const links = [
    { href: L("/plan"), label: t.nav.plan },
    { href: L("/discover?type=services"), label: t.nav.services },
    { href: L("/venues"), label: t.nav.venues },
    { href: L("/events"), label: t.nav.events },
  ];
  const secondary = [
    { href: L("/guides"), label: t.nav.guides },
    { href: L("/become-a-vendor"), label: t.nav.listBusiness },
    { href: L("/organise"), label: t.nav.sellTickets },
    { href: L("/locations"), label: t.nav.locations },
    { href: L("/help"), label: t.footer.help },
    { href: "/account", label: "Sign in / My account" },
  ];
  const prefs = prefsProps(locale, t);
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-navy focus:px-4 focus:py-2 focus:text-white">
        {t.nav.skip}
      </a>
      <TopRibbon text={t.nav.announce} cta={t.nav.announceCta} href={L("/become-a-vendor")} />
      <HeaderShell>
        <Container className="flex h-[72px] items-center gap-3 sm:gap-6">
          <Link href={L("/")} className="shrink-0" aria-label={`${site.name} — ${t.common.home}`}>
            <LogoBlock />
          </Link>
          <nav aria-label={t.nav.menu} className="ms-auto hidden items-center gap-7 text-[0.92rem] text-navy lg:flex">
            {links.map((l) => <Link key={l.href} href={l.href} className="underline-offset-[6px] hover:underline">{l.label}</Link>)}
          </nav>
          <div className="ms-auto flex items-center justify-end gap-1.5 lg:ms-4">
            <Link href={L("/discover")} className="hidden h-9 w-9 items-center justify-center rounded-full text-navy/80 hover:bg-mist hover:text-navy md:inline-flex" aria-label={t.nav.search}>
              <Search className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden />
            </Link>
            <Link href="/account" className="hidden h-9 w-9 items-center justify-center rounded-full text-navy/80 hover:bg-mist hover:text-navy md:inline-flex" aria-label="Sign in or open your account" prefetch={false}>
              <UserRound className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden />
            </Link>
            <div className="hidden sm:block">
              <PreferencesButton {...prefs} />
            </div>
            <span className="hidden min-[360px]:block">
              <Link href={L("/events")} className={buttonClass("gold", "sm")}>
                {t.nav.tickets}
              </Link>
            </span>
            <MobileMenu links={links} secondary={secondary} labels={prefs.labels} brand={t.nav.menu}>
              <PreferencesButton {...prefs} />
            </MobileMenu>
          </div>
        </Container>
      </HeaderShell>
      <LanguageSuggest locale={locale} messages={suggestMessages} />
    </>
  );
}

export function SiteFooter({ locale, t }: { locale: Locale; t: Dictionary }) {
  const L = (p: string) => localePath(locale, p);
  const popular = cities;
  const cols: { title: string; links: { href: string; label: string }[] }[] = [
    {
      title: t.footer.explore,
      links: [
        { href: L("/plan"), label: t.nav.plan },
        { href: L("/discover"), label: t.nav.services },
        { href: L("/venues"), label: t.nav.venues },
        { href: L("/events"), label: t.nav.events },
        { href: L("/inspiration"), label: t.footer.inspiration },
        { href: L("/guides"), label: t.nav.guides },
      ],
    },
    {
      title: t.footer.business,
      links: [
        { href: L("/become-a-vendor"), label: t.nav.listBusiness },
        { href: L("/organise"), label: t.nav.sellTickets },
        { href: L("/pricing"), label: t.footer.pricing },
      ],
    },
    {
      title: t.footer.company,
      links: [
        { href: L("/how-it-works"), label: t.footer.howItWorks },
        { href: L("/trust"), label: t.footer.trust },
        { href: L("/help"), label: t.footer.help },
        { href: L("/locations"), label: t.nav.locations },
      ],
    },
  ];
  const social = cols.concat([{ title: t.footer.legal, links: [
    { href: L("/legal/terms"), label: t.footer.terms },
    { href: L("/legal/privacy"), label: t.footer.privacy },
    { href: L("/legal/cookies"), label: t.footer.cookies },
    { href: L("/legal/refunds"), label: t.footer.refunds },
  ] }]);
  return (
    <footer className="paper bg-navy text-white">
      <Container className="pb-10 pt-20 sm:pt-24">
        <div className="grid gap-14 lg:grid-cols-[1.1fr_1.6fr]">
          <div>
            <h2 className="display caps text-[2.6rem] leading-none text-apricot sm:text-[3.2rem]">{t.home.subscribe}</h2>
            <p className="mb-8 mt-4 max-w-sm text-sm leading-relaxed text-white/75">{t.home.newsletterLead}</p>
            <div className="max-w-md"><NewsletterForm dark labels={{ email: t.home.emailLabel, subscribe: t.home.subscribe, done: t.home.subscribed }} /></div>
          </div>
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-4">
            {social.map((c) => (
              <div key={c.title}>
                <h2 className="mb-4 text-sm font-semibold text-apricot">{c.title}</h2>
                <ul className="space-y-2.5 text-sm">
                  {c.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="text-white/80 underline-offset-4 hover:text-white hover:underline">{l.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-16 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/15 pt-8 text-sm">
          {popular.map((c) => (
            <Link key={c.slug} href={L(`/locations/${c.slug}`)} className="text-white/75 hover:text-apricot">{c.name}</Link>
          ))}
        </div>
        <div className="mt-14 flex flex-col items-start gap-8 md:flex-row md:items-end md:justify-between">
          <Wordmark className="h-auto w-full max-w-[460px] text-apricot" />
          <p className="max-w-sm text-sm text-white/75 md:text-end">{t.footer.tagline}</p>
        </div>
        <div className="mt-10 flex flex-col gap-4 border-t border-white/15 pt-8 text-xs text-white/70 md:flex-row md:items-center md:justify-between">
          <span>© {new Date().getUTCFullYear()} {site.name}. {t.footer.rights}</span>
          <nav aria-label={t.nav.language} className="flex flex-wrap gap-x-4 gap-y-1">
            {locales.map((l) => (
              <Link key={l} href={localePath(l, "/")} hrefLang={localeMeta[l].hreflang} lang={l} className={l === locale ? "font-semibold text-white" : "hover:text-white"} aria-current={l === locale ? "true" : undefined}>
                {localeMeta[l].name}
              </Link>
            ))}
          </nav>
        </div>
      </Container>
    </footer>
  );
}
