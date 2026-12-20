import Link from "next/link";
import { cities, countries, regions } from "@/config/markets";
import { localeMeta, localePath, locales, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { site } from "@/config/site";
import { Search, UserRound } from "lucide-react";
import { Ampersand, LogoBlock } from "./brand";
import { TopRibbon, HeaderShell } from "./chrome-client";
import { KangaBorder } from "./flair";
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
        <Container className="flex h-[72px] items-center gap-6">
          <Link href={L("/")} className="shrink-0" aria-label={`${site.name} — ${t.common.home}`}>
            <LogoBlock />
          </Link>
          <div className="ms-auto flex items-center justify-end gap-1.5">
            <Link href={L("/discover")} className="hidden h-9 w-9 items-center justify-center rounded-full text-navy/80 hover:bg-mist hover:text-navy md:inline-flex" aria-label={t.nav.search}>
              <Search className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden />
            </Link>
            <Link href="/account" className="hidden h-9 w-9 items-center justify-center rounded-full text-navy/80 hover:bg-mist hover:text-navy md:inline-flex" aria-label="Sign in or open your account" prefetch={false}>
              <UserRound className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden />
            </Link>
            <div className="hidden sm:block">
              <PreferencesButton {...prefs} />
            </div>
            <Link href={L("/events")} className={buttonClass("gold", "sm")}>
              {t.nav.tickets}
            </Link>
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
    <footer className="bg-white px-3 pb-3 text-navy sm:px-5 sm:pb-5">
      <div className="overflow-hidden rounded-[30px] bg-apricot sm:rounded-[40px]">
      <KangaBorder tone="navy" />
      <Container className="pb-10 pt-16 sm:pt-20">
        <div className="grid gap-10 md:grid-cols-2">
          <Ampersand className="h-12 w-auto" />
          <p className="display text-[1.9rem] leading-[1.15] sm:text-[2.4rem]">{t.footer.tagline}</p>
        </div>
        <div className="mt-28 grid gap-12 lg:grid-cols-[1.3fr_2fr] sm:mt-40">
          <div>
            <h2 className="eyebrow !text-navy">{t.home.newsletterTitle}</h2>
            <p className="mb-5 mt-2 max-w-xs text-sm leading-relaxed text-navy/75">{t.home.newsletterLead}</p>
            <div className="max-w-sm"><NewsletterForm labels={{ email: t.home.emailLabel, subscribe: t.home.subscribe, done: t.home.subscribed }} /></div>
            <div className="mt-8 grid max-w-sm grid-cols-3 gap-x-4 gap-y-2 text-sm">
              {popular.map((c) => (
                <Link key={c.slug} href={L(`/locations/${c.slug}`)} className="text-navy/75 hover:text-navy">{c.name}</Link>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-4">
            {social.map((c) => (
              <div key={c.title}>
                <h2 className="eyebrow mb-4 !text-navy">{c.title}</h2>
                <ul className="space-y-3 text-sm">
                  {c.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="text-navy/75 hover:text-navy">{l.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <p aria-hidden className="display mt-20 select-none whitespace-nowrap text-[13vw] leading-[0.9] tracking-[-0.03em] sm:mt-28 xl:text-[11.5rem]">{site.name}</p>
        <div className="mt-10 flex flex-col gap-4 border-t border-navy/15 pt-8 text-xs text-navy/75 md:flex-row md:items-center md:justify-between">
          <span>© {new Date().getUTCFullYear()} {site.name}. {t.footer.rights}</span>
          <nav aria-label={t.nav.language} className="flex flex-wrap gap-x-4 gap-y-1">
            {locales.map((l) => (
              <Link key={l} href={localePath(l, "/")} hrefLang={localeMeta[l].hreflang} lang={l} className={l === locale ? "font-semibold text-navy" : "hover:text-navy"} aria-current={l === locale ? "true" : undefined}>
                {localeMeta[l].name}
              </Link>
            ))}
          </nav>
        </div>
      </Container>
      </div>
    </footer>
  );
}
