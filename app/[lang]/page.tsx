import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, BadgeCheck, ShieldCheck, Star } from "lucide-react";
import { categories, groups } from "@/config/categories";
import { cities, citiesInRegion, cityCountry, regions } from "@/config/markets";
import { eventTypes, occasions } from "@/config/occasions";
import { guides } from "@/content/guides";
import { EventCard, TileLink, VendorCard } from "@/components/cards";
import { HeroSearch } from "@/components/hero-search";
import { Carousel, Tabs } from "@/components/misc-client";
import { Plate } from "@/components/plate";
import { ButtonLink, Container, EmptyState, Section, SectionHeader, TextLink } from "@/components/ui";
import { listEvents, listVendors, withSponsoredEvents, withSponsoredVendors } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { locale, t } = await resolveLocale(params);
  return { ...pageMetadata({ title: t.meta.homeTitle, description: t.meta.homeDescription, path: "/", locale }), title: { absolute: t.meta.homeTitle } };
}

const featuredCategories = ["wedding-venues", "wedding-photographers", "caterers", "decorators", "djs", "wedding-planners", "makeup-artists", "sound-and-lighting"];
/** Generated editorial photography (Figma AI). Everything else falls back to brand plates. */
const occasionPhotos: Record<string, string> = { wedding: "/photos/hero-wedding.jpg", corporate: "/photos/conference.jpg", conference: "/photos/conference.jpg" };

/** Wide photo card with an overlaid title and action (gallery "feature" block). */
function FeatureCard({ eyebrow, title, href, cta, children }: { eyebrow: string; title: string; href: string; cta: string; children: React.ReactNode }) {
  return (
    <div className="group relative overflow-hidden rounded-[var(--radius-lg)] bg-navy text-white">
      <div className="aspect-[4/5] sm:aspect-[16/9] lg:aspect-[2/1]">{children}</div>
      <div className="photo-fade absolute inset-0" aria-hidden />
      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-5 p-6 sm:flex-row sm:items-end sm:justify-between sm:p-8">
        <div>
          <p className="text-base text-white/90 sm:text-lg">{eyebrow}</p>
          <h2 className="display mt-1 text-[1.8rem] leading-[1.05] sm:text-[2.6rem]">{title}</h2>
        </div>
        <ButtonLink href={href} variant="gold" className="self-start sm:self-auto">{cta}</ButtonLink>
      </div>
    </div>
  );
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { locale, t, L } = await resolveLocale(params);
  const vendors = (await withSponsoredVendors(await listVendors(), "home")).slice(0, 8);
  const events = (await withSponsoredEvents(await listEvents(), "home")).slice(0, 8);

  const steps = (keys: [string, string][]) => (
    <ol className="grid gap-6 md:grid-cols-3">
      {keys.map(([title, body], i) => (
        <li key={title} className="rounded-[var(--radius-lg)] bg-ivory p-7">
          <span className="display text-5xl text-burgundy">0{i + 1}</span>
          <h3 className="mt-4 text-xl font-extrabold uppercase">{title}</h3>
          <p className="mt-2 leading-relaxed text-ink-2">{body}</p>
        </li>
      ))}
    </ol>
  );

  return (
    <>
      {/* 1 — Full-bleed hero */}
      <section className="relative" aria-labelledby="hero-title">
        <div className="relative h-[86svh] min-h-[560px] overflow-hidden rounded-b-[2rem] bg-navy sm:rounded-b-[3rem]">
          <Image src="/photos/hero-wedding.jpg" alt="" fill priority sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-navy/70 via-navy/10 to-navy/80" aria-hidden />
          <Container className="relative flex h-full flex-col justify-end pb-28 sm:pb-32">
            <p className="reveal text-base font-bold uppercase text-apricot">{t.home.eyebrow}</p>
            <h1 id="hero-title" className="display reveal reveal-2 mt-3 max-w-4xl text-[2.1rem] leading-[0.95] text-white min-[400px]:text-[2.5rem] sm:text-[4.4rem] lg:text-[5.6rem]">
              {t.home.title}
            </h1>
          </Container>
        </div>
        {/* Search sits across the hero edge */}
        <Container className="relative z-10 -mt-20">
          <div className="reveal reveal-3 rounded-[var(--radius-lg)] bg-ivory p-4 shadow-[0_24px_60px_-20px_rgba(14,26,59,0.45)] sm:p-6">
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
        </Container>
      </section>

      {/* 2 — Intro: photo + overlapping navy card */}
      <section className="pt-16 sm:pt-24" aria-labelledby="intro">
        <Container>
          <div className="grid items-center lg:grid-cols-2">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-lg)] lg:rounded-e-none">
              <Image src="/photos/planner.jpg" alt={t.home.ctaPlan} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
            </div>
            <div className="on-dark relative -mt-10 rounded-[var(--radius-lg)] bg-navy p-8 text-white sm:mx-8 sm:p-10 lg:mx-0 lg:-ms-0 lg:mt-0 lg:py-14">
              <h2 id="intro" className="display text-[1.8rem] leading-[1.05] sm:text-[2.3rem]">{t.home.occasionsTitle}</h2>
              <p className="mt-5 text-lg leading-relaxed text-white/90">{t.home.subtitle}</p>
              <p className="mt-4 leading-relaxed text-white/80">{t.home.occasionsLead}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <ButtonLink href={L("/plan")} variant="gold">{t.home.ctaPlan}</ButtonLink>
                <ButtonLink href={L("/events")} variant="light">{t.home.ctaEvents}</ButtonLink>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* 3 — Occasions carousel */}
      <Section labelledBy="occasions">
        <Container>
          <SectionHeader id="occasions" title={t.home.ctaPlan} action={<TextLink href={L("/plan")}>{t.home.ctaPlan}</TextLink>} />
          <Carousel label={t.home.ctaPlan}>
            {occasions.map((o, i) => (
              <TileLink key={o.slug} href={L(`/plan?occasion=${o.slug}`)} title={o.name[locale]} tag={t.home.tabPlan}>
                <Plate photo={occasionPhotos[o.slug]} motif={o.motif} tone={(["charcoal", "terracotta", "ink", "olive"] as const)[i % 4]} seed={o.slug} sizes="(min-width: 1024px) 25vw, 80vw" className="aspect-[3/4]" />
              </TileLink>
            ))}
          </Carousel>
        </Container>
      </Section>

      {/* 4 — Popular services */}
      <Section labelledBy="categories" className="pt-0 sm:pt-0">
        <Container>
          <SectionHeader id="categories" title={t.home.categoriesTitle} lead={t.home.categoriesLead} action={<TextLink href={L("/discover?type=services")}>{t.common.viewAll}</TextLink>} />
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {featuredCategories.map((slug) => {
              const c = categories.find((x) => x.slug === slug)!;
              const g = groups.find((x) => x.id === c.group)!;
              return (
                <li key={slug}>
                  <Link href={L(`/${slug}`)} className="group flex h-full items-center gap-4 rounded-[var(--radius-md)] border-2 border-navy p-4 transition-colors hover:bg-navy hover:text-white">
                    <Plate motif={g.motif} tone="charcoal" seed={slug} className="h-12 w-12 shrink-0 rounded-[10px]" />
                    <span className="flex-1">
                      <span className="block font-extrabold uppercase leading-tight">{c.name[locale]}</span>
                      <span className="mt-0.5 line-clamp-1 block text-sm opacity-75">{g.name[locale]}</span>
                    </span>
                    <ArrowUpRight className="h-5 w-5 shrink-0 rtl:-scale-x-100" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        </Container>
      </Section>

      {/* 5 — Professionals carousel */}
      <Section labelledBy="featured" className="pt-0 sm:pt-0">
        <Container>
          <SectionHeader id="featured" title={t.home.featuredTitle} lead={t.home.featuredLead} action={vendors.length > 0 ? <TextLink href={L("/discover?type=services")}>{t.common.viewAll}</TextLink> : undefined} />
          {vendors.length > 0 ? (
            <Carousel label={t.home.featuredTitle}>{vendors.map((v) => <VendorCard key={v.slug} vendor={v} locale={locale} t={t} />)}</Carousel>
          ) : (
            <EmptyState title={t.home.launchingTitle} body={t.home.launchingBody} action={<ButtonLink href={L("/become-a-vendor")}>{t.home.joinVendor}</ButtonLink>} />
          )}
        </Container>
      </Section>

      {/* 6 — Events carousel */}
      <Section labelledBy="events" className="pt-0 sm:pt-0">
        <Container>
          <SectionHeader id="events" title={t.home.eventsTitle} lead={t.home.eventsLead} action={<TextLink href={L("/events")}>{t.common.viewAll}</TextLink>} />
          {events.length > 0 ? (
            <Carousel label={t.home.eventsTitle}>{events.map((e) => <EventCard key={e.slug} event={e} locale={locale} t={t} />)}</Carousel>
          ) : (
            <EmptyState title={t.home.launchingTitle} body={t.home.launchingBody} action={<ButtonLink href={L("/organise")}>{t.home.joinOrganiser}</ButtonLink>} />
          )}
        </Container>
      </Section>

      {/* 7 — Navy band: ticketing feature */}
      <Section tone="navy" labelledBy="feature-organise">
        <Container>
          <FeatureCard eyebrow={t.how.organisers} title={t.home.joinOrganiser} href={L("/organise")} cta={t.common.learnMore}>
            <Image src="/photos/conference.jpg" alt="" fill sizes="(min-width: 1320px) 1240px, 100vw" className="object-cover object-[50%_30%]" />
          </FeatureCard>
          <div className="mt-16 grid gap-6 md:grid-cols-3">
            {[
              { icon: BadgeCheck, title: t.trust.verifiedTitle, body: t.trust.verifiedBody },
              { icon: ShieldCheck, title: t.trust.protectedTitle, body: t.trust.protectedBody },
              { icon: Star, title: t.trust.genuineTitle, body: t.trust.genuineBody },
            ].map(({ icon: Icon, title, body }) => (
              <div key={title} className="rounded-[var(--radius-lg)] border-2 border-white/90 p-7">
                <Icon className="h-8 w-8 text-apricot" strokeWidth={1.6} aria-hidden />
                <h3 className="mt-5 text-lg font-extrabold uppercase">{title}</h3>
                <p className="mt-2 leading-relaxed text-white/80">{body}</p>
              </div>
            ))}
          </div>
          <div className="mt-8">
            <Link href={L("/trust")} className="font-extrabold uppercase text-apricot underline underline-offset-4">{t.trust.readMore}</Link>
          </div>
        </Container>
      </Section>

      {/* 8 — Burgundy band: global cities + join feature */}
      <Section tone="burgundy" labelledBy="global">
        <Container>
          <SectionHeader id="global" dark title={t.home.globalTitle} lead={t.home.globalLead} action={<Link href={L("/locations")} className="inline-flex h-11 items-center rounded-xl border-2 border-white px-4 text-sm font-extrabold uppercase hover:bg-white hover:text-burgundy">{t.common.viewAll}</Link>} />
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
            {regions.map((r) => (
              <div key={r.id}>
                <h3 className="border-b-2 border-white/80 pb-3 text-sm font-extrabold uppercase text-apricot">{t.regions[r.id]}</h3>
                <ul className="mt-4 space-y-2.5">
                  {citiesInRegion(r.id).slice(0, 8).map((c) => (
                    <li key={c.slug}>
                      <Link href={L(`/locations/${c.slug}`)} className="group flex items-baseline justify-between gap-2 font-bold uppercase hover:text-apricot">
                        <span>{c.name}</span>
                        <span className="text-xs font-medium text-white/70">{cityCountry(c).currency}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-20">
            <FeatureCard eyebrow={t.home.joinLead} title={t.home.joinTitle} href={L("/become-a-vendor")} cta={t.home.joinVendor}>
              <Plate motif="arch" tone="charcoal" seed="join-feature" className="h-full w-full" />
            </FeatureCard>
          </div>
        </Container>
      </Section>

      {/* 9 — How it works */}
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

      {/* 10 — Guides carousel */}
      <Section labelledBy="guides" className="pt-0 sm:pt-0">
        <Container>
          <SectionHeader id="guides" title={t.home.guidesTitle} lead={t.home.guidesLead} action={<TextLink href={L("/guides")}>{t.common.viewAll}</TextLink>} />
          <Carousel label={t.home.guidesTitle}>
            {guides.map((g) => (
              <TileLink key={g.slug} href={L(`/guides/${g.slug}`)} title={g.title} sub={`${g.readMinutes} min`} tag={g.kicker}>
                <Plate motif={g.motif} tone={g.tone} seed={g.slug} className="aspect-[3/4]" />
              </TileLink>
            ))}
          </Carousel>
        </Container>
      </Section>
    </>
  );
}
