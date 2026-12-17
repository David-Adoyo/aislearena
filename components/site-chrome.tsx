import Link from "next/link";
import { cities, countries, regions } from "@/config/markets";
import { localeMeta, localePath, locales, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { site } from "@/config/site";
import { Ampersand, Wordmark } from "./brand";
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
    { href: L("/guides"), label: t.nav.guides },
  ];
  const secondary = [
    { href: L("/become-a-vendor"), label: t.nav.listBusiness },
    { href: L("/organise"), label: t.nav.sellTickets },
    { href: L("/locations"), label: t.nav.locations },
  ];
  const prefs = prefsProps(locale, t);
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-charcoal focus:px-4 focus:py-2 focus:text-ivory">
        {t.nav.skip}
      </a>
      <header className="sticky top-0 z-40 border-b hairline bg-ivory/90 backdrop-blur-md supports-[backdrop-filter]:bg-ivory/80">
        <Container className="flex h-[4.25rem] items-center gap-6">
          <Link href={L("/")} className="shrink-0 text-[1.55rem]" aria-label={`${site.name} — ${t.common.home}`}>
            <Wordmark />
          </Link>
          <nav aria-label="Primary" className="hidden flex-1 items-center gap-1 lg:flex">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="rounded-full px-3 py-2 text-[0.9rem] font-medium text-ink-2 transition-colors hover:bg-champagne hover:text-charcoal">
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="ms-auto flex items-center gap-1 lg:ms-0">
            <div className="hidden sm:block">
              <PreferencesButton {...prefs} />
            </div>
            <Link href={L("/organise")} className="hidden rounded-full px-3 py-2 text-[0.9rem] font-medium text-ink-2 hover:text-charcoal xl:inline-flex">
              {t.nav.sellTickets}
            </Link>
            <span className="hidden md:block">
              <Link href={L("/become-a-vendor")} className={buttonClass("primary", "sm")}>
                {t.nav.listBusiness}
              </Link>
            </span>
            <MobileMenu links={links} secondary={secondary} labels={prefs.labels}>
              <PreferencesButton {...prefs} />
            </MobileMenu>
          </div>
        </Container>
      </header>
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
    <footer className="on-dark bg-charcoal text-sand">
      <Container className="py-16 sm:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_2fr]">
          <div>
            <Link href={L("/")} className="text-[2rem]" aria-label={site.name}>
              <Wordmark tone="light" />
            </Link>
            <p className="mt-4 max-w-sm leading-relaxed">{t.footer.tagline}</p>
            <p className="display mt-6 text-lg italic text-gold">{site.tagline}</p>
            <div className="mt-8 max-w-md">
              <p className="mb-3 font-semibold text-ivory">{t.home.newsletterTitle}</p>
              <NewsletterForm labels={{ email: t.home.emailLabel, subscribe: t.home.subscribe, done: t.home.subscribed }} dark />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-4">
            {cols.map((c) => (
              <div key={c.title}>
                <h2 className="mb-4 text-xs font-semibold uppercase tracking-[0.14em] text-gold">{c.title}</h2>
                <ul className="space-y-2.5 text-sm">
                  {c.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="hover:text-ivory">{l.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div>
              <h2 className="mb-4 text-xs font-semibold uppercase tracking-[0.14em] text-gold">{t.footer.cities}</h2>
              <ul className="space-y-2.5 text-sm">
                {popular.map((c) => (
                  <li key={c.slug}>
                    <Link href={L(`/locations/${c.slug}`)} className="hover:text-ivory">{c.name}</Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
        <div className="mt-14 flex flex-col gap-6 border-t border-ivory/10 pt-8 text-sm md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <Ampersand className="h-5 w-auto text-gold" />
            <span>© {new Date().getUTCFullYear()} {site.name}. {t.footer.rights}</span>
          </div>
          <nav aria-label={t.footer.legal} className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href={L("/legal/terms")} className="hover:text-ivory">{t.footer.terms}</Link>
            <Link href={L("/legal/privacy")} className="hover:text-ivory">{t.footer.privacy}</Link>
            <Link href={L("/legal/cookies")} className="hover:text-ivory">{t.footer.cookies}</Link>
            <Link href={L("/legal/refunds")} className="hover:text-ivory">{t.footer.refunds}</Link>
          </nav>
          <nav aria-label={t.nav.language} className="flex flex-wrap gap-x-3 gap-y-1">
            {locales.map((l) => (
              <Link key={l} href={localePath(l, "/")} hrefLang={localeMeta[l].hreflang} lang={l} className={l === locale ? "text-ivory" : "hover:text-ivory"} aria-current={l === locale ? "true" : undefined}>
                {localeMeta[l].name}
              </Link>
            ))}
          </nav>
        </div>
      </Container>
    </footer>
  );
}
