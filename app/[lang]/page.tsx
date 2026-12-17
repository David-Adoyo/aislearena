import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, ShieldCheck, Star } from "lucide-react";
import { categories, groups } from "@/config/categories";
import { cities, citiesInRegion, cityCountry, regions } from "@/config/markets";
import { eventTypes, occasions } from "@/config/occasions";
import { guides } from "@/content/guides";
import { EventCard, TileLink, VendorCard } from "@/components/cards";
import { HeroSearch } from "@/components/hero-search";
import { NearYouFilter, Tabs } from "@/components/misc-client";
import { Plate } from "@/components/plate";
import { Ampersand } from "@/components/brand";
import { NewsletterForm } from "@/components/forms";
import { ButtonLink, Container, EmptyState, Section, SectionHeader, TextLink } from "@/components/ui";
import { eventCity, listEvents, listVendors } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { locale, t } = await resolveLocale(params);
  return { ...pageMetadata({ title: t.meta.homeTitle, description: t.meta.homeDescription, path: "/", locale }), title: { absolute: t.meta.homeTitle } };
}

const featuredCategories = ["wedding-venues", "wedding-photographers", "caterers", "decorators", "djs", "wedding-planners", "makeup-artists", "sound-and-lighting"];

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { locale, t, L } = await resolveLocale(params);
  const vendors = listVendors().filter((v) => !v.venue).slice(0, 4);
  const venues = listVendors({ venuesOnly: true }).slice(0, 3);
  const events = listEvents().slice(0, 9);

  const steps = (keys: [string, string][]) => (
    <ol className="grid gap-8 md:grid-cols-3">
      {keys.map(([title, body], i) => (
        <li key={title} className="border-t border-charcoal pt-6">
          <span className="display text-4xl text-gold-text">0{i + 1}</span>
          <h3 className="mt-4 text-xl font-semibold">{title}</h3>
          <p className="mt-2 leading-relaxed text-ink-2">{body}</p>
        </li>
      ))}
    </ol>
  );

  return (
    <>
      {/* 1 — Hero */}
      <section className="relative overflow-hidden border-b hairline" aria-labelledby="hero-title">
        <Container className="grid items-center gap-12 pb-16 pt-10 sm:pt-14 lg:grid-cols-[1.45fr_1fr] lg:gap-16 lg:pb-24 lg:pt-20">
          <div className="relative z-10">
            <p className="eyebrow reveal">{t.home.eyebrow}</p>
            <h1 id="hero-title" className="display reveal reveal-2 mt-5 text-[3rem] leading-[0.98] sm:text-[4.4rem] lg:text-[5.4rem]">
              {t.home.title}
            </h1>
            <p className="reveal reveal-3 mt-6 max-w-xl text-lg leading-relaxed text-ink-2 sm:text-xl">{t.home.subtitle}</p>
            <div className="reveal reveal-4 mt-9">
              <HeroSearch
                actions={{ plan: L("/plan"), hire: L("/discover"), events: L("/discover") }}
                occasions={occasions.map((o) => ({ value: o.slug, label: o.name[locale] }))}
                categories={categories.map((c) => ({ value: c.slug, label: c.name[locale] }))}
                eventTypes={eventTypes.map((e) => ({ value: e.slug, label: e.name[locale] }))}
                cities={cities.map((c) => ({ value: c.slug, label: `${c.name}, ${cityCountry(c).name}`, country: c.country, group: t.regions[cityCountry(c).region] }))}
                labels={{
                  tabPlan: t.home.tabPlan, tabHire: t.home.tabHire, tabEvents: t.home.tabEvents, what: t.home.fieldWhat, where: t.home.fieldWhere,
                  when: t.home.fieldWhen, guests: t.home.fieldGuests, service: t.home.fieldService, kind: t.home.fieldKind, search: t.home.searchButton, anywhere: t.common.anywhere,
                }}
              />
            </div>
            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3 text-sm">
              <TextLink href={L("/plan")}>{t.home.ctaPlan}</TextLink>
              <TextLink href={L("/discover?type=services")}>{t.home.ctaServices}</TextLink>
              <TextLink href={L("/events")}>{t.home.ctaEvents}</TextLink>
            </div>
          </div>
          <div className="relative hidden lg:block" aria-hidden>
            <div className="grid h-[560px] grid-cols-6 grid-rows-6 gap-3">
              <Plate motif="arch" tone="terracotta" seed="hero-a" className="col-span-4 row-span-4 rounded-t-[200px] rounded-b-[var(--radius-lg)]" />
              <Plate motif="sun" tone="gold" seed="hero-b" className="col-span-2 row-span-3 rounded-[var(--radius-lg)]" />
              <Plate motif="note" tone="charcoal" seed="hero-c" className="col-span-2 row-span-3 rounded-[var(--radius-lg)]" />
              <Plate motif="bloom" tone="olive" seed="hero-d" className="col-span-2 row-span-2 rounded-[var(--radius-lg)]" />
              <Plate motif="table" tone="champagne" seed="hero-e" className="col-span-2 row-span-2 rounded-[var(--radius-lg)]" />
            </div>
            <div className="absolute -bottom-6 -start-6 flex items-center gap-3 rounded-full bg-charcoal py-3 pe-6 ps-3 text-ivory shadow-xl">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gold/15"><Ampersand className="h-6 w-auto text-gold" /></span>
              <span lang="en" dir="ltr" className="display text-lg italic">Plan it. Book it. Ticket it.</span>
            </div>
          </div>
        </Container>
      </section>

      {/* 2 — Occasions */}
      <Section labelledBy="occasions">
        <Container>
          <SectionHeader id="occasions" eyebrow="Aisle" title={t.home.occasionsTitle} lead={t.home.occasionsLead} action={<TextLink href={L("/plan")}>{t.home.ctaPlan}</TextLink>} />
          <ul className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-4">
            {occasions.map((o, i) => (
              <li key={o.slug}>
                <TileLink href={L(`/plan?occasion=${o.slug}`)} title={o.name[locale]}>
                  <Plate motif={o.motif} tone={(["terracotta", "olive", "charcoal", "gold", "champagne", "ink"] as const)[i % 6]} seed={o.slug} className="aspect-[4/5] rounded-[var(--radius-lg)] transition-transform duration-700 group-hover:scale-[1.02]" />
                </TileLink>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      {/* 3 — Categories */}
      <Section tone="champagne" labelledBy="categories">
        <Container>
          <SectionHeader id="categories" title={t.home.categoriesTitle} lead={t.home.categoriesLead} action={<TextLink href={L("/discover?type=services")}>{t.common.viewAll}</TextLink>} />
          <ul className="grid gap-px overflow-hidden rounded-[var(--radius-lg)] border border-sand bg-sand sm:grid-cols-2 lg:grid-cols-4">
            {featuredCategories.map((slug) => {
              const c = categories.find((x) => x.slug === slug)!;
              const g = groups.find((x) => x.id === c.group)!;
              return (
                <li key={slug} className="bg-ivory">
                  <Link href={L(`/${slug}`)} className="group flex h-full items-center gap-4 p-5 transition-colors hover:bg-white">
                    <Plate motif={g.motif} tone="charcoal" seed={slug} className="h-14 w-14 shrink-0 rounded-full" />
                    <span>
                      <span className="block font-semibold">{c.name[locale]}</span>
                      <span className="mt-0.5 line-clamp-1 block text-sm text-ink-3">{g.name[locale]}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Container>
      </Section>

      {/* 4 — Featured professionals */}
      <Section labelledBy="featured">
        <Container>
          <SectionHeader id="featured" title={t.home.featuredTitle} lead={t.home.featuredLead} action={vendors.length > 0 ? <TextLink href={L("/discover?type=services")}>{t.common.viewAll}</TextLink> : undefined} />
          {vendors.length > 0 ? (
            <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
              {vendors.map((v) => <VendorCard key={v.slug} vendor={v} locale={locale} t={t} />)}
            </div>
          ) : (
            <EmptyState title={t.home.launchingTitle} body={t.home.launchingBody} action={<ButtonLink href={L("/become-a-vendor")}>{t.home.joinVendor}</ButtonLink>} />
          )}
        </Container>
      </Section>

      {/* 5 — Venues */}
      {venues.length > 0 && (
        <Section tone="champagne" labelledBy="venues">
          <Container>
            <SectionHeader id="venues" title={t.home.venuesTitle} lead={t.home.venuesLead} action={<TextLink href={L("/venues")}>{t.common.viewAll}</TextLink>} />
            <div className="grid gap-x-6 gap-y-12 md:grid-cols-3">
              {venues.map((v) => <VendorCard key={v.slug} vendor={v} locale={locale} t={t} />)}
            </div>
          </Container>
        </Section>
      )}

      {/* 6 — Events */}
      <Section labelledBy="events">
        <Container>
          <SectionHeader id="events" eyebrow="Arena" title={t.home.eventsTitle} lead={t.home.eventsLead} action={<TextLink href={L("/events")}>{t.common.viewAll}</TextLink>} />
          {events.length > 0 ? (
            <NearYouFilter
              labels={{ nearYou: t.home.nearYou, all: t.home.allMarkets }}
              items={events.map((e) => ({ key: e.slug, country: eventCity(e).country.code, node: <EventCard event={e} locale={locale} t={t} /> }))}
            />
          ) : (
            <EmptyState title={t.home.launchingTitle} body={t.home.launchingBody} action={<ButtonLink href={L("/organise")}>{t.home.joinOrganiser}</ButtonLink>} />
          )}
        </Container>
      </Section>

      {/* 7 — Global */}
      <Section tone="charcoal" labelledBy="global">
        <Container>
          <SectionHeader id="global" dark title={t.home.globalTitle} lead={t.home.globalLead} action={<Link href={L("/locations")} className="text-sm font-semibold text-gold underline underline-offset-4">{t.common.viewAll}</Link>} />
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
            {regions.map((r) => (
              <div key={r.id}>
                <h3 className="border-b border-ivory/15 pb-3 text-xs font-semibold uppercase tracking-[0.14em] text-gold">{t.regions[r.id]}</h3>
                <ul className="mt-4 space-y-2.5">
                  {citiesInRegion(r.id).slice(0, 8).map((c) => (
                    <li key={c.slug}>
                      <Link href={L(`/locations/${c.slug}`)} className="group flex items-baseline justify-between gap-2 text-sand hover:text-ivory">
                        <span className="display text-lg">{c.name}</span>
                        <span className="text-xs text-ink-3 group-hover:text-sand">{cityCountry(c).currency}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      {/* 8 — How it works */}
      <Section labelledBy="how">
        <Container>
          <SectionHeader id="how" title={t.home.howTitle} action={<TextLink href={L("/how-it-works")}>{t.common.learnMore}</TextLink>} />
          <Tabs
            label={t.home.howTitle}
            tabs={[
              { key: "planners", label: t.how.planners, content: steps([[t.how.p1t, t.how.p1b], [t.how.p2t, t.how.p2b], [t.how.p3t, t.how.p3b]]) },
              { key: "vendors", label: t.how.vendors, content: steps([[t.how.v1t, t.how.v1b], [t.how.v2t, t.how.v2b], [t.how.v3t, t.how.v3b]]) },
              { key: "organisers", label: t.how.organisers, content: steps([[t.how.o1t, t.how.o1b], [t.how.o2t, t.how.o2b], [t.how.o3t, t.how.o3b]]) },
            ]}
          />
        </Container>
      </Section>

      {/* 9 — Trust */}
      <Section tone="champagne" labelledBy="trust">
        <Container>
          <SectionHeader id="trust" title={t.home.trustTitle} action={<TextLink href={L("/trust")}>{t.trust.readMore}</TextLink>} />
          <div className="grid gap-6 md:grid-cols-3">
            {[
              { icon: BadgeCheck, title: t.trust.verifiedTitle, body: t.trust.verifiedBody },
              { icon: ShieldCheck, title: t.trust.protectedTitle, body: t.trust.protectedBody },
              { icon: Star, title: t.trust.genuineTitle, body: t.trust.genuineBody },
            ].map(({ icon: Icon, title, body }) => (
              <div key={title} className="rounded-[var(--radius-lg)] bg-ivory p-7">
                <Icon className="h-7 w-7 text-gold-text" strokeWidth={1.5} aria-hidden />
                <h3 className="mt-5 text-lg font-semibold">{title}</h3>
                <p className="mt-2 leading-relaxed text-ink-2">{body}</p>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      {/* 10 — Guides */}
      <Section labelledBy="guides">
        <Container>
          <SectionHeader id="guides" title={t.home.guidesTitle} lead={t.home.guidesLead} action={<TextLink href={L("/guides")}>{t.common.viewAll}</TextLink>} />
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {guides.map((g) => (
              <TileLink key={g.slug} href={L(`/guides/${g.slug}`)} title={g.title} sub={`${g.kicker} · ${g.readMinutes} min`}>
                <Plate motif={g.motif} tone={g.tone} seed={g.slug} className="aspect-[4/3] rounded-[var(--radius-lg)]" />
              </TileLink>
            ))}
          </div>
        </Container>
      </Section>

      {/* 11 — Join + newsletter */}
      <section className="border-t hairline" aria-labelledby="join">
        <Container className="grid gap-12 py-16 sm:py-24 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2 id="join" className="display text-[2.2rem] leading-tight sm:text-[2.8rem]">{t.home.joinTitle}</h2>
            <p className="mt-4 max-w-lg text-lg leading-relaxed text-ink-2">{t.home.joinLead}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href={L("/become-a-vendor")} size="lg">{t.home.joinVendor}</ButtonLink>
              <ButtonLink href={L("/organise")} size="lg" variant="secondary">{t.home.joinOrganiser}</ButtonLink>
            </div>
          </div>
          <div className="rounded-[var(--radius-xl)] bg-champagne p-8 sm:p-10">
            <h2 className="display text-2xl">{t.home.newsletterTitle}</h2>
            <p className="mb-6 mt-2 text-ink-2">{t.home.newsletterLead}</p>
            <NewsletterForm labels={{ email: t.home.emailLabel, subscribe: t.home.subscribe, done: t.home.subscribed }} />
          </div>
        </Container>
      </section>
    </>
  );
}
