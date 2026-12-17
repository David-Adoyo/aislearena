import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRightLeft, ArrowUpRight, Armchair, BadgeCheck, Building2, CalendarHeart, Camera, LayoutDashboard, ListChecks,
  Music, QrCode, Scale, Sparkles, Ticket, Users, Wallet, WifiOff,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { categories } from "@/config/categories";
import { cities, cityCountry } from "@/config/markets";
import { eventTypes, occasions } from "@/config/occasions";
import { guides } from "@/content/guides";
import { VendorCard } from "@/components/cards";
import { HeroSearch } from "@/components/hero-search";
import { Carousel } from "@/components/misc-client";
import { Plate } from "@/components/plate";
import { ButtonLink, Container, EmptyState } from "@/components/ui";
import { listVendors, withSponsoredVendors } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";
import { cn } from "@/lib/cn";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { locale, t } = await resolveLocale(params);
  return { ...pageMetadata({ title: t.meta.homeTitle, description: t.meta.homeDescription, path: "/", locale }), title: { absolute: t.meta.homeTitle } };
}

/** Generated editorial photography (Figma AI). Everything else falls back to brand plates. */
const occasionPhotos: Record<string, string> = { wedding: "/photos/hero-wedding.jpg", corporate: "/photos/conference.jpg", conference: "/photos/conference.jpg" };

/** A cluster of three overlapping app-style icon tiles. */
function IconCluster({ icons }: { icons: LucideIcon[] }) {
  const tones = ["bg-apricot text-navy", "bg-navy-2 text-apricot ring-1 ring-white/15", "bg-white text-navy"];
  return (
    <div className="flex justify-center" aria-hidden>
      {icons.map((Icon, i) => (
        <span key={i} className={cn("grid h-14 w-14 place-items-center rounded-[16px] shadow-[0_10px_30px_rgba(0,0,0,0.45)]", tones[i], i > 0 && "-ms-4", i === 0 && "z-30 -rotate-6", i === 1 && "z-20", i === 2 && "z-10 rotate-6")}>
          <Icon className="h-7 w-7" strokeWidth={1.7} />
        </span>
      ))}
    </div>
  );
}

function PathRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-white/10 py-3 text-sm">
      <dt className="font-medium text-white">{label}</dt>
      <dd className="text-end text-white/60">{value}</dd>
    </div>
  );
}

const photo = (src: string, sizes: string, extra = "") => <Image src={src} alt="" fill sizes={sizes} className={cn("object-cover", extra)} />;

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { locale, t, L } = await resolveLocale(params);
  const x = t.landing;
  const vendors = (await withSponsoredVendors(await listVendors(), "home")).slice(0, 4);
  const showcase = ["nairobi", "lagos", "london", "dubai", "new-york", "mumbai", "paris", "sao-paulo", "cape-town", "singapore", "toronto", "accra"]
    .map((s) => cities.find((c) => c.slug === s))
    .filter((c): c is (typeof cities)[number] => Boolean(c));

  const products = [
    { key: "plan", title: t.home.ctaPlan, sub: x.planSub, body: x.planBody, href: L("/plan"), cta: x.start, media: photo("/photos/planner.jpg", "(min-width: 1024px) 25vw, 50vw") },
    { key: "hire", title: t.nav.services, sub: x.hireSub, body: x.hireBody, href: L("/discover?type=services"), cta: x.browse, media: <Plate motif="bloom" tone="gold" seed="hire-card" className="absolute inset-0" /> },
    { key: "venues", title: t.nav.venues, sub: x.venuesSub, body: x.venuesBody, href: L("/venues"), cta: x.browse, media: <Plate motif="arch" tone="ink" seed="venue-card" className="absolute inset-0" /> },
    { key: "tickets", title: t.nav.events, sub: x.ticketsSub, body: x.ticketsCardBody, href: L("/events"), cta: x.sell, media: photo("/photos/conference.jpg", "(min-width: 1024px) 25vw, 50vw") },
  ];

  const wide = "(min-width: 1024px) 760px, 90vw";
  const highlights: { title: string; icon: LucideIcon; media: React.ReactNode }[] = [
    { title: x.h1, icon: Scale, media: photo("/photos/planner.jpg", wide, "opacity-80") },
    { title: x.h2, icon: Wallet, media: <Plate motif="ring" tone="charcoal" seed="hl-pay" className="absolute inset-0" /> },
    { title: x.h3, icon: WifiOff, media: photo("/photos/conference.jpg", wide, "opacity-80") },
    { title: x.h4, icon: Armchair, media: <Plate motif="star" tone="gold" seed="hl-seats" className="absolute inset-0" /> },
    { title: x.h5, icon: LayoutDashboard, media: photo("/photos/hero-wedding.jpg", wide, "opacity-80") },
  ];

  const third = "(min-width: 1024px) 33vw, 100vw";
  const paths = [
    { title: t.how.planners, media: photo("/photos/hero-wedding.jpg", third), cost: x.plannerCost, tools: x.plannerTools, pay: x.plannerPay, best: x.plannerBest, primary: { href: L("/plan"), label: x.start } },
    { title: t.how.vendors, media: photo("/photos/planner.jpg", third), cost: x.proCost, tools: x.proTools, pay: x.proPay, best: x.proBest, primary: { href: L("/become-a-vendor"), label: t.home.joinVendor } },
    { title: t.how.organisers, media: photo("/photos/conference.jpg", third), cost: x.orgCost, tools: x.orgTools, pay: x.orgPay, best: x.orgBest, primary: { href: L("/organise"), label: t.home.joinOrganiser } },
  ];

  const pocketChips: [LucideIcon, string][] = [[QrCode, x.chipQr], [ArrowRightLeft, x.chipTransfer], [WifiOff, x.chipOffline]];

  return (
    <div className="on-dark bg-night text-white">
      {/* 1 — Centred headline over a glowing, rounded hero photograph */}
      <section aria-labelledby="hero-title" className="relative overflow-hidden pt-14 sm:pt-20">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[700px] bg-[radial-gradient(50%_60%_at_50%_30%,rgba(254,205,140,0.16),transparent_70%)]" aria-hidden />
        <Container className="relative max-w-[1120px]">
          <h1 id="hero-title" className="display reveal text-center text-[2.6rem] leading-[1.02] min-[420px]:text-[3rem] sm:text-[4.2rem] lg:text-[4.6rem]">
            {x.heroA} <span className="script text-apricot">{x.heroScript}</span>
          </h1>
          <div className="glow reveal reveal-2 relative mt-10 overflow-hidden rounded-[28px] sm:mt-14 sm:rounded-[36px]">
            <div className="relative aspect-[4/5] sm:aspect-[16/9]">
              <Image src="/photos/hero-wedding.jpg" alt="Guests raising a toast at a candlelit garden wedding reception" fill priority sizes="(min-width: 1120px) 1120px, 100vw" className="object-cover" />
              <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_35%,rgba(7,13,34,0.55)_65%,rgba(7,13,34,0.92))]" aria-hidden />
              <div className="absolute inset-x-0 bottom-0 max-w-xl p-6 sm:p-10">
                <h2 className="display text-[1.6rem] leading-[1.15] sm:text-[2.1rem]">{x.introTitle}</h2>
                <p className="mt-3 leading-relaxed text-white/80">{t.home.subtitle}</p>
              </div>
            </div>
          </div>

          {/* Search, framed like an app panel */}
          <div className="reveal reveal-3 mt-6 rounded-[28px] bg-white p-4 text-navy shadow-[0_30px_90px_rgba(0,0,0,0.5)] sm:p-6">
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

          {/* 2 — "What's new" split card */}
          <div className="card-dark mt-6 grid gap-8 rounded-[28px] p-6 sm:rounded-[36px] sm:p-8 lg:grid-cols-2 lg:items-center lg:p-10">
            <div>
              <span className="grid h-12 w-12 place-items-center rounded-[14px] bg-apricot text-navy"><Ticket className="h-6 w-6" strokeWidth={1.8} aria-hidden /></span>
              <p className="mt-6 flex items-center gap-2 text-sm font-medium">
                {t.nav.sellTickets}
                <span className="rounded-full bg-apricot px-2 py-0.5 text-[0.68rem] font-semibold text-navy">New</span>
              </p>
              <h2 className="display mt-2 text-[1.8rem] leading-[1.1] sm:text-[2.3rem]">{x.ticketsTitle}</h2>
              <p className="mt-4 max-w-md leading-relaxed text-white/70">{x.ticketsBody}</p>
              <div className="mt-7 flex flex-wrap gap-2">
                <ButtonLink href={L("/organise")} variant="gold" size="sm">{t.home.joinOrganiser}</ButtonLink>
                <ButtonLink href={L("/events")} variant="light" size="sm">{t.home.ctaEvents}</ButtonLink>
              </div>
            </div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-[22px] ring-1 ring-white/10">
              <Image src="/photos/conference.jpg" alt="A speaker on stage in front of a conference audience" fill sizes="(min-width: 1024px) 520px, 100vw" className="object-cover" />
              <div className="absolute bottom-4 start-4 flex items-center gap-2 rounded-full bg-night/80 px-3 py-1.5 text-xs backdrop-blur">
                <QrCode className="h-4 w-4 text-apricot" aria-hidden /> {x.chipQr}
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* 3 — Muted statement and three icon clusters */}
      <section className="pb-8 pt-28 sm:pt-36" aria-labelledby="own-line">
        <Container className="max-w-[1120px]">
          <h2 id="own-line" className="display mx-auto max-w-3xl text-center text-[1.6rem] leading-[1.2] text-white/45 sm:text-[2.1rem]">{x.ownLine}</h2>
          <ul className="mt-16 grid gap-12 sm:grid-cols-3">
            {[
              { icons: [CalendarHeart, ListChecks, Users], text: x.pillarPlan },
              { icons: [Camera, Music, BadgeCheck], text: x.pillarHire },
              { icons: [Ticket, QrCode, Sparkles], text: x.pillarTickets },
            ].map((p) => (
              <li key={p.text} className="text-center">
                <IconCluster icons={p.icons} />
                <p className="mx-auto mt-5 max-w-[16rem] text-sm leading-relaxed text-white/60">{p.text}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* 4 — Four product cards */}
      <section className="py-16" aria-label={x.platformEyebrow}>
        <Container className="max-w-[1120px]">
          <ul className="grid gap-x-4 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((p) => (
              <li key={p.key} className="flex flex-col text-center">
                <Link href={p.href} className="card-dark group relative block aspect-square overflow-hidden rounded-[28px]" aria-label={p.title}>
                  <div className="absolute inset-0 transition-transform duration-700 ease-[var(--ease-out-soft)] group-hover:scale-[1.04]">{p.media}</div>
                </Link>
                <h3 className="display mt-6 text-[1.55rem]">{p.title}</h3>
                <p className="mt-1 text-white/80">{p.sub}</p>
                <p className="mx-auto mt-4 max-w-[17rem] flex-1 text-[0.82rem] leading-relaxed text-white/55">{p.body}</p>
                <div className="mt-6 flex justify-center gap-2">
                  <ButtonLink href={p.href} variant="light" size="sm">{x.explore}</ButtonLink>
                  <ButtonLink href={p.href} variant="gold" size="sm">{p.cta}</ButtonLink>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-20 text-center">
            <p className="text-xs text-white/45">{x.availableIn}</p>
            <ul className="mt-4 flex flex-wrap justify-center gap-x-8 gap-y-3">
              {showcase.map((c) => (
                <li key={c.slug}>
                  <Link href={L(`/locations/${c.slug}`)} className="display text-lg text-white/45 transition-colors hover:text-white">{c.name}</Link>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      {/* 5 — Platform statement and wide highlight carousel */}
      <section className="py-24 sm:py-32" aria-labelledby="platform">
        <Container className="max-w-[1120px] text-center">
          <p className="eyebrow">{x.platformEyebrow}</p>
          <h2 id="platform" className="display mx-auto mt-3 max-w-3xl text-[2.3rem] leading-[1.08] sm:text-[3.4rem]">
            {x.platformTitle} <span className="script text-apricot">{x.platformScript}</span>
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-white/60">{x.platformLead}</p>
          <div className="mt-8"><ButtonLink href={L("/how-it-works")} variant="gold">{t.home.howTitle}</ButtonLink></div>
        </Container>
        <Container className="mt-14 max-w-[1120px]">
          <Carousel label={x.platformEyebrow} wide>
            {highlights.map((h) => (
              <div key={h.title} className="card-dark relative aspect-[4/5] overflow-hidden rounded-[28px] sm:aspect-[16/10]">
                {h.media}
                <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,13,34,0.92)_0%,rgba(7,13,34,0.35)_55%,transparent)]" aria-hidden />
                <div className="relative p-7 sm:p-9">
                  <span className="grid h-10 w-10 place-items-center rounded-[12px] bg-apricot text-navy"><h.icon className="h-5 w-5" aria-hidden /></span>
                  <p className="display mt-5 max-w-md text-[1.5rem] leading-[1.2] sm:text-[1.8rem]">{h.title}</p>
                </div>
              </div>
            ))}
          </Carousel>
        </Container>
      </section>

      {/* 6 — Aurora band: occasions */}
      <section className="aurora py-24 sm:py-32" aria-labelledby="celebrate">
        <Container className="max-w-[1120px] text-center">
          <h2 id="celebrate" className="display mx-auto max-w-2xl text-[2.2rem] leading-[1.08] sm:text-[3.2rem]">{x.celebrateTitle}</h2>
          <p className="mx-auto mt-4 max-w-xl text-white/70">{x.celebrateLead}</p>
          <ul className="mt-10 flex flex-wrap justify-center gap-3">
            {occasions.slice(0, 6).map((o) => (
              <li key={o.slug}>
                <Link href={L(`/plan?occasion=${o.slug}`)} className="flex h-[88px] w-[104px] flex-col items-center justify-center gap-2 rounded-[18px] bg-night/70 text-xs ring-1 ring-white/10 backdrop-blur transition-colors hover:bg-navy-2">
                  <Plate motif={o.motif} tone="charcoal" seed={`pill-${o.slug}`} className="h-8 w-8 rounded-[9px]" />
                  <span className="line-clamp-1 px-1">{o.name[locale]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
        <Container className="mt-12 max-w-[1120px]">
          <Carousel label={x.celebrateTitle} wide>
            {occasions.map((o, i) => (
              <Link key={o.slug} href={L(`/plan?occasion=${o.slug}`)} className="group grid overflow-hidden rounded-[28px] bg-night/60 ring-1 ring-white/10 backdrop-blur sm:grid-cols-2">
                <div className="p-7 text-start sm:p-9">
                  <p className="text-xs text-apricot">{t.home.tabPlan}</p>
                  <h3 className="display mt-2 text-[1.7rem] leading-[1.15]">{o.name[locale]}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-white/65">{t.home.occasionsLead}</p>
                  <span className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-apricot">{t.home.ctaPlan} <ArrowUpRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden /></span>
                </div>
                <div className="relative min-h-[220px] overflow-hidden">
                  <Plate photo={occasionPhotos[o.slug]} motif={o.motif} tone={(["charcoal", "ink"] as const)[i % 2]} seed={o.slug} sizes="(min-width: 1024px) 380px, 90vw" className="absolute inset-0 transition-transform duration-700 group-hover:scale-[1.04]" />
                </div>
              </Link>
            ))}
          </Carousel>
        </Container>
      </section>

      {/* 7 — Light band: marketplace inside an app-window frame */}
      <section className="relative overflow-hidden bg-page py-24 text-navy sm:py-32" aria-labelledby="market">
        <Container className="max-w-[1120px] text-center">
          <p className="eyebrow !text-ink-3">{x.marketEyebrow}</p>
          <h2 id="market" className="display mx-auto mt-3 max-w-2xl text-[2.3rem] leading-[1.08] sm:text-[3.2rem]">{x.marketTitle}</h2>
          <p className="mx-auto mt-4 max-w-xl text-ink-2">{x.marketLead}</p>
          <div className="mt-7"><ButtonLink href={L("/discover?type=services")} variant="secondary" size="sm"><Building2 className="h-4 w-4" aria-hidden />{x.marketCta}</ButtonLink></div>
        </Container>
        <Container className="relative mt-14 max-w-[1120px]">
          <div className="pointer-events-none absolute inset-0 hidden xl:block" aria-hidden>
            {([["-start-20 top-6 -rotate-12", "ring"], ["-start-28 top-60 rotate-[10deg]", "bloom"], ["-end-20 top-12 rotate-12", "note"], ["-end-28 top-72 -rotate-6", "cake"]] as const).map(([pos, motif]) => (
              <Plate key={pos} motif={motif} tone="charcoal" seed={pos} className={cn("absolute h-16 w-16 rounded-[18px] opacity-80 shadow-xl blur-[1px]", pos)} />
            ))}
          </div>
          <div className="relative rounded-[32px] bg-white p-2 shadow-[0_40px_100px_-30px_rgba(7,13,34,0.45)] ring-1 ring-navy/10">
            <div className="on-dark rounded-[26px] bg-night p-5 text-start text-white sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="display text-2xl">{t.nav.services}</p>
                <Link href={L("/discover")} className="rounded-full bg-white/10 px-4 py-1.5 text-xs text-white/70 hover:bg-white/15">{t.nav.search} …</Link>
              </div>
              <ul className="scrollbar-none mt-5 flex gap-2 overflow-x-auto">
                {categories.slice(0, 9).map((c) => (
                  <li key={c.slug} className="shrink-0">
                    <Link href={L(`/${c.slug}`)} className="inline-flex rounded-full bg-white/[0.07] px-3 py-1.5 text-xs text-white/80 hover:bg-white/15">{c.name[locale]}</Link>
                  </li>
                ))}
              </ul>
              {vendors.length > 0 ? (
                <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {vendors.map((v) => <li key={v.slug}><VendorCard vendor={v} locale={locale} t={t} /></li>)}
                </ul>
              ) : (
                <div className="mt-6 text-navy">
                  <EmptyState title={t.home.launchingTitle} body={t.home.launchingBody} action={<ButtonLink href={L("/become-a-vendor")}>{t.home.joinVendor}</ButtonLink>} />
                </div>
              )}
            </div>
          </div>
        </Container>
      </section>

      {/* 8 — Tickets in your pocket */}
      <section className="py-24 sm:py-32" aria-labelledby="pocket">
        <Container className="max-w-[1120px]">
          <div className="glow card-dark grid overflow-hidden rounded-[28px] sm:rounded-[36px] lg:grid-cols-[1fr_1.2fr]">
            <div className="p-7 sm:p-10 lg:py-14">
              <span className="grid h-12 w-12 place-items-center rounded-[14px] bg-apricot text-navy"><QrCode className="h-6 w-6" aria-hidden /></span>
              <h2 id="pocket" className="display mt-6 text-[2rem] leading-[1.1] sm:text-[2.6rem]">{x.pocketTitle}</h2>
              <p className="mt-4 max-w-md leading-relaxed text-white/70">{x.pocketBody}</p>
              <ul className="mt-7 flex flex-wrap gap-2">
                {pocketChips.map(([Icon, label]) => (
                  <li key={label} className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-3.5 py-1.5 text-xs ring-1 ring-white/10">
                    <Icon className="h-3.5 w-3.5 text-apricot" aria-hidden /> {label}
                  </li>
                ))}
              </ul>
              <div className="mt-8"><ButtonLink href={L("/events")} variant="gold" size="sm">{t.home.ctaEvents}</ButtonLink></div>
            </div>
            <div className="relative min-h-[300px]">
              <Image src="/photos/planner.jpg" alt="An event planner arranging flowers on a long reception table" fill sizes="(min-width: 1024px) 600px, 100vw" className="object-cover" />
            </div>
          </div>
        </Container>
      </section>

      {/* 9 — Choose your path */}
      <section className="pb-24 sm:pb-32" aria-labelledby="paths">
        <Container className="max-w-[1120px]">
          <p className="eyebrow text-center">{x.pathEyebrow}</p>
          <h2 id="paths" className="display mt-3 text-center text-[2.2rem] leading-[1.1] sm:text-[3rem]">{x.pathTitle}</h2>
          <ul className="mt-12 grid gap-4 lg:grid-cols-3">
            {paths.map((p) => (
              <li key={p.title} className="card-dark flex flex-col overflow-hidden rounded-[24px]">
                <div className="relative aspect-[16/10]">{p.media}</div>
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="display text-[1.6rem]">{p.title}</h3>
                  <dl className="mt-4">
                    <PathRow label={x.rowCost} value={p.cost} />
                    <PathRow label={x.rowTools} value={p.tools} />
                    <PathRow label={x.rowPay} value={p.pay} />
                  </dl>
                  <p className="mt-5 flex-1 text-sm leading-relaxed text-white/60"><span className="font-medium text-white">{x.bestFor}</span> {p.best}</p>
                  <div className="mt-6 flex flex-wrap gap-2">
                    <ButtonLink href={p.primary.href} variant="gold" size="sm">{p.primary.label}</ButtonLink>
                    <ButtonLink href={L("/how-it-works")} variant="light" size="sm">{t.common.learnMore}</ButtonLink>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* 10 — Guides as a tilted, staggered wall fading into the light page */}
      <section className="bg-[linear-gradient(180deg,var(--color-night)_0%,var(--color-night)_60%,var(--color-page)_100%)] pb-24 pt-8" aria-labelledby="guides">
        <Container className="max-w-[1120px] text-center">
          <h2 id="guides" className="display mx-auto max-w-2xl text-[2.2rem] leading-[1.1] sm:text-[3rem]">{x.guidesTitle}</h2>
          <p className="mx-auto mt-3 max-w-lg text-white/60">{x.guidesLead}</p>
        </Container>
        <Container className="mt-14 max-w-[900px]">
          <ul className="columns-1 gap-5 sm:columns-2 lg:columns-3">
            {guides.slice(0, 6).map((g, i) => (
              <li key={g.slug} className={cn("mb-5 break-inside-avoid", ["-rotate-2", "rotate-1", "rotate-2", "-rotate-1", "rotate-1", "-rotate-2"][i % 6])}>
                <Link href={L(`/guides/${g.slug}`)} className="block overflow-hidden rounded-[20px] bg-navy text-start shadow-[0_24px_50px_rgba(0,0,0,0.4)] ring-1 ring-white/10 transition-transform hover:-translate-y-1">
                  <div className="p-5">
                    <p className="text-xs text-apricot">{g.kicker} · {g.readMinutes} min</p>
                    <p className="mt-2 font-medium leading-snug">{g.title}</p>
                  </div>
                  {i % 2 === 0 && <Plate motif={g.motif} tone={g.tone} seed={g.slug} className="aspect-[4/3]" />}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-8 text-center"><ButtonLink href={L("/guides")} variant="primary" size="sm">{t.common.viewAll}</ButtonLink></div>
        </Container>
      </section>
    </div>
  );
}
