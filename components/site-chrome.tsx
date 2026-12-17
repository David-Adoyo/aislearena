import Link from "next/link";
import { cities, countries, regions } from "@/config/markets";
import { localeMeta, localePath, locales, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { site } from "@/config/site";
import { Search, UserRound } from "lucide-react";
import { Ampersand, LogoBlock } from "./brand";
import { AnnouncementBar, HeaderShell } from "./chrome-client";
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
      <AnnouncementBar text={t.nav.announce} cta={t.nav.announceCta} href={L("/become-a-vendor")} close={t.nav.close} />
      <HeaderShell>
        <Container className="flex items-center gap-6 py-4 lg:py-6">
          <Link href={L("/")} className="shrink-0 text-[0.95rem] lg:text-[1.15rem]" aria-label={`${site.name} — ${t.common.home}`}>
            <LogoBlock />
          </Link>
          <nav aria-label="Primary" className="hidden flex-1 items-center gap-1 lg:flex">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-[0.92rem] font-bold uppercase tracking-[0.01em] transition-colors hover:text-apricot">
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="ms-auto flex items-center gap-3 lg:ms-0">
            <Link href={L("/discover")} className="hidden h-10 w-10 items-center justify-center rounded-full hover:bg-white/10 md:inline-flex" aria-label={t.nav.search}>
              <Search className="h-6 w-6" strokeWidth={1.8} aria-hidden />
            </Link>
            <Link href="/account" className="hidden h-10 w-10 items-center justify-center rounded-full hover:bg-white/10 md:inline-flex" aria-label="Sign in or open your account" prefetch={false}>
              <UserRound className="h-6 w-6" strokeWidth={1.8} aria-hidden />
            </Link>
            <div className="hidden sm:block">
              <PreferencesButton {...prefs} />
            </div>
            <Link href={L("/events")} className={buttonClass("gold", "sm")}>
              {t.nav.tickets}
            </Link>
            <MobileMenu links={links} secondary={secondary} labels={prefs.labels}>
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
  const popular = ["nairobi", "lagos", "london", "dubai", "new-york", "mumbai", "cape-town", "paris", "sao-paulo", "singapore", "toronto", "accra"]
    .map((s) => cities.find((c) => c.slug === s)!)
    .filter(Boolean);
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
  return (
    <footer className="on-dark bg-navy text-white">
      <Container className="py-16 sm:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_1.6fr_1fr]">
          <div>
            <p className="text-xl font-extrabold uppercase">{site.name}</p>
            <p className="mt-2 max-w-xs leading-relaxed text-white/85">{t.footer.tagline}</p>
            <p className="mt-6 font-bold uppercase text-apricot">{site.tagline}</p>
            <div className="mt-8 grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
              {popular.map((c) => (
                <Link key={c.slug} href={L(`/locations/${c.slug}`)} className="text-white/80 hover:text-apricot">{c.name}</Link>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            {cols.map((c) => (
              <div key={c.title}>
                <h2 className="mb-5 text-sm font-extrabold uppercase text-apricot">{c.title}</h2>
                <ul className="space-y-3.5">
                  {c.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="font-bold uppercase text-white hover:text-apricot">{l.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="h-fit rounded-[var(--radius-lg)] border-2 border-white p-6">
            <p className="text-xl font-extrabold uppercase">{t.home.newsletterTitle}</p>
            <p className="mb-5 mt-1 text-white/85">{t.home.newsletterLead}</p>
            <NewsletterForm labels={{ email: t.home.emailLabel, subscribe: t.home.subscribe, done: t.home.subscribed }} dark />
          </div>
        </div>
        <div className="mt-16 flex flex-col gap-6 border-t-2 border-white pt-8 text-sm md:flex-row md:items-center md:justify-between">
          <nav aria-label={t.footer.legal} className="flex flex-wrap gap-x-8 gap-y-2">
            <Link href={L("/legal/terms")} className="hover:text-apricot">{t.footer.terms}</Link>
            <Link href={L("/legal/privacy")} className="hover:text-apricot">{t.footer.privacy}</Link>
            <Link href={L("/legal/cookies")} className="hover:text-apricot">{t.footer.cookies}</Link>
            <Link href={L("/legal/refunds")} className="hover:text-apricot">{t.footer.refunds}</Link>
          </nav>
          <div className="flex items-center gap-3 text-white/80">
            <Ampersand className="h-5 w-auto text-apricot" />
            <span>© {new Date().getUTCFullYear()} {site.name}. {t.footer.rights}</span>
          </div>
          <nav aria-label={t.nav.language} className="flex flex-wrap gap-x-3 gap-y-1">
            {locales.map((l) => (
              <Link key={l} href={localePath(l, "/")} hrefLang={localeMeta[l].hreflang} lang={l} className={l === locale ? "font-bold text-apricot" : "hover:text-apricot"} aria-current={l === locale ? "true" : undefined}>
                {localeMeta[l].name}
              </Link>
            ))}
          </nav>
        </div>
      </Container>
    </footer>
  );
}
