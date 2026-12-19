import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRightLeft, BadgeCheck, Smartphone, QrCode, ReceiptText, ShieldCheck, Ticket, WifiOff, Armchair, Scale } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { categories } from "@/config/categories";
import { cities, cityCountry } from "@/config/markets";
import { eventTypes, occasions } from "@/config/occasions";
import { guides } from "@/content/guides";
import { HeroSearch } from "@/components/hero-search";
import { Notch } from "@/components/notch";
import { Plate } from "@/components/plate";
import { Container } from "@/components/ui";
import { eventCity, isPast, listEvents, listVendors, withSponsoredEvents, withSponsoredVendors } from "@/lib/data";
import { formatEventDate } from "@/lib/dates";
import { pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";
import { cn } from "@/lib/cn";
import { slotPhoto } from "@/config/photos";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { locale, t } = await resolveLocale(params);
  return { ...pageMetadata({ title: t.meta.homeTitle, description: t.meta.homeDescription, path: "/", locale }), title: { absolute: t.meta.homeTitle } };
}

/** A section's own photo (config/photos.ts), or a plain brand panel until it has one. */
function SlotImage({ slot, sizes, className, priority }: { slot: string; sizes: string; className?: string; priority?: boolean }) {
  const ph = slotPhoto(slot);
  return ph
    ? <Image src={ph.src} alt={ph.alt} fill priority={priority} sizes={sizes} className={cn("object-cover", className)} />
    : <Plate className="absolute inset-0" />;
}

/** Mono uppercase link with a leading dot. */
function DotLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return <Link href={href} className={cn("dot-link", className)}>{children}</Link>;
}

/** Big serif heading on the left, short text and a dot link on the right. */
function SplitIntro({ id, title, accent, lead, link }: { id: string; title: string; accent?: string; lead: string; link?: { href: string; label: string } }) {
  return (
    <div className="grid gap-8 md:grid-cols-2 md:gap-16">
      <h2 id={id} className="display text-[2.4rem] text-navy sm:text-[3.4rem] lg:text-[4rem]">
        {title}{accent && <> <em className="not-italic text-navy/60">{accent}</em></>}
      </h2>
      <div className="md:pt-3">
        <p className="max-w-lg text-[1.05rem] leading-relaxed text-ink-2 sm:text-lg">{lead}</p>
        {link && <DotLink href={link.href} className="mt-7">{link.label}</DotLink>}
      </div>
    </div>
  );
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { locale, t, L } = await resolveLocale(params);
  const x = t.landing;
  const vendors = await withSponsoredVendors(await listVendors({}), "home");
  const events = (await withSponsoredEvents((await listEvents({})).filter((e) => !isPast(e)), "home")).slice(0, 3);
  const half = Math.ceil(vendors.length / 2);
  const rows = [vendors.slice(0, half), vendors.slice(half)];

  const benefits: { icon: LucideIcon; text: string }[] = [
    { icon: Scale, text: x.h1 }, { icon: Smartphone, text: x.h2 }, { icon: WifiOff, text: x.h3 }, { icon: Armchair, text: x.h4 },
  ];
  const trust: [LucideIcon, string][] = [
    [Smartphone, "M-Pesa"], [QrCode, x.chipQr], [ArrowRightLeft, x.chipTransfer], [WifiOff, x.chipOffline],
    [ReceiptText, x.pillarHire], [BadgeCheck, x.pillarTickets], [ShieldCheck, t.footer.trust], [Ticket, t.nav.sellTickets],
  ];

  return (
    <div className="bg-white text-navy">
      {/* 1 — Inset rounded hero photograph with a notched corner */}
      <section aria-labelledby="hero-title" className="px-3 pt-2 sm:px-5">
        <div className="relative overflow-hidden rounded-[30px] sm:rounded-[40px]">
          <div className="relative min-h-[620px] sm:min-h-[680px] lg:h-[calc(100svh-96px)] lg:max-h-[860px]">
            <SlotImage slot="home.hero" priority sizes="100vw" />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,13,34,0.15)_0%,transparent_35%,rgba(7,13,34,0.78)_100%)]" aria-hidden />
            <div className="absolute inset-x-0 bottom-0 p-6 pb-32 sm:p-12 sm:pb-14 sm:pe-40 lg:p-16 lg:pe-44">
              <p className="eyebrow !text-white/85">{x.platformEyebrow} · Kenya</p>
              <h1 id="hero-title" className="display reveal mt-4 max-w-4xl text-[3rem] text-apricot min-[420px]:text-[3.6rem] sm:text-[5rem] lg:text-[6.4rem]">
                {x.heroA} {x.heroScript}
              </h1>
              <p className="reveal reveal-2 mt-5 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">{t.home.subtitle}</p>
            </div>
          </div>
          <Notch size={112} radius={36} dot="h-12 w-12 sm:h-14 sm:w-14" />
        </div>
      </section>

      {/* Search, on a mist panel */}
      <Container className="relative mt-6">
        <div className="rounded-[30px] bg-mist p-4 sm:p-6">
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

      {/* 2 — Platform statement, then two notched photo cards */}
      <section className="py-24 sm:py-36" aria-labelledby="platform">
        <Container>
          <SplitIntro id="platform" title={x.platformTitle} accent={x.platformScript} lead={x.platformLead} link={{ href: L("/how-it-works"), label: t.home.howTitle }} />
          <ul className="mt-16 grid gap-5 md:grid-cols-2">
            {[
              { slot: "home.plan", title: t.home.ctaPlan, sub: x.planBody, href: L("/plan") },
              { slot: "home.venues", title: t.nav.venues, sub: x.venuesBody, href: L("/venues") },
            ].map((c) => (
              <li key={c.slot}>
                <Link href={c.href} className="group relative block h-full overflow-hidden rounded-[30px] bg-mist">
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <div className="absolute inset-0 transition-transform duration-700 group-hover:scale-[1.03]"><SlotImage slot={c.slot} sizes="(min-width: 768px) 50vw, 100vw" /></div>
                  </div>
                  <div className="p-7 pe-28 sm:p-9 sm:pe-32">
                    <h3 className="display text-[2rem] sm:text-[2.4rem]">{c.title}</h3>
                    <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-2">{c.sub}</p>
                  </div>
                  <Notch size={76} radius={26} bg="bg-white" dot="h-5 w-5 transition-transform group-hover:scale-125" />
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* 3 — Mist panel with stacked benefit circles */}
      <section aria-labelledby="own-line">
        <Container>
          <div className="grid items-center gap-12 overflow-hidden rounded-[30px] bg-mist p-8 sm:rounded-[40px] sm:p-14 lg:grid-cols-[1fr_1.15fr]">
            <div>
              <p className="eyebrow">{x.pathEyebrow}</p>
              <h2 id="own-line" className="display mt-4 text-[2.2rem] sm:text-[3rem]">{x.ownLine}</h2>
              <DotLink href={L("/plan")} className="mt-8">{x.start}</DotLink>
            </div>
            <ul className="grid grid-cols-2 gap-3 sm:gap-4">
              {benefits.map((b, i) => (
                <li key={b.text} className={cn("flex aspect-square flex-col items-center justify-center rounded-full p-5 text-center sm:p-10", i === 0 || i === 3 ? "bg-apricot" : "bg-white")}>
                  <b.icon className="h-6 w-6 shrink-0" strokeWidth={1.5} aria-hidden />
                  <p className="mt-3 text-[0.78rem] leading-snug sm:text-[0.95rem]">{b.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      {/* 4 — Wide apricot bar link */}
      <Container className="mt-5">
        <Link href={L("/organise")} className="group flex items-center justify-between gap-6 rounded-full bg-apricot px-7 py-5 sm:px-10 sm:py-6">
          <span className="dot-link !no-underline">{t.nav.sellTickets}</span>
          <span className="display hidden text-[1.6rem] md:block">{x.ticketsTitle}</span>
          <span className="grid h-10 w-10 place-items-center rounded-full bg-navy text-apricot transition-transform group-hover:translate-x-1 rtl:-scale-x-100" aria-hidden>→</span>
        </Link>
      </Container>

      {/* 5 — Big photo card: the marketplace */}
      <section className="py-24 sm:py-36" aria-labelledby="market">
        <Container>
          <div className="relative overflow-hidden rounded-[30px] sm:rounded-[40px]">
            <div className="relative min-h-[600px] sm:min-h-[640px]">
              <SlotImage slot="home.sell" sizes="(min-width: 1320px) 1320px, 100vw" />
              <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,13,34,0.78)_0%,rgba(7,13,34,0.25)_50%,rgba(7,13,34,0.7)_100%)]" aria-hidden />
              <div className="absolute inset-x-0 top-0 p-7 sm:p-12">
                <p className="eyebrow !text-white/80">{x.marketEyebrow}</p>
                <h2 id="market" className="display mt-4 max-w-3xl text-[2.4rem] text-apricot sm:text-[3.8rem]">{x.marketTitle}</h2>
                <p className="mt-4 max-w-xl leading-relaxed text-white/85">{x.marketLead}</p>
                <Link href={L("/discover?type=services")} className="dot-link mt-7 rounded-full bg-white px-5 py-3 !no-underline">{x.marketCta}</Link>
              </div>
              <div className="absolute inset-x-0 bottom-0 flex flex-wrap gap-2 p-7 sm:p-12">
                {[
                  { href: L("/discover?type=services"), label: t.nav.services },
                  { href: L("/venues"), label: t.nav.venues },
                  { href: L("/events"), label: t.nav.events },
                ].map((b) => (
                  <Link key={b.href} href={b.href} className="rounded-full bg-apricot/85 px-5 py-3 text-sm font-medium text-navy backdrop-blur transition-colors hover:bg-apricot">{b.label}</Link>
                ))}
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* 5b — Occasions, each with its own photograph */}
      <section className="pb-24 sm:pb-36" aria-labelledby="celebrate">
        <Container>
          <SplitIntro id="celebrate" title={x.celebrateTitle} lead={x.celebrateLead} link={{ href: L("/plan"), label: t.home.ctaPlan }} />
          <ul className="mt-14 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {occasions.map((o) => (
              <li key={o.slug}>
                <Link href={L(`/plan?occasion=${o.slug}`)} className="group relative block aspect-[3/4] overflow-hidden rounded-[24px] sm:rounded-[30px]">
                  <div className="absolute inset-0 transition-transform duration-700 group-hover:scale-[1.04]">
                    <SlotImage slot={`occasion.${o.slug}`} sizes="(min-width: 1024px) 25vw, 50vw" />
                  </div>
                  <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_50%,rgba(7,13,34,0.75))]" aria-hidden />
                  <h3 className="display absolute bottom-0 start-0 p-5 pe-16 text-[1.35rem] leading-[1.1] text-white sm:p-6 sm:pe-20 sm:text-[1.7rem]">{o.name[locale]}</h3>
                  <Notch size={52} radius={18} dot="h-3 w-3 transition-transform group-hover:scale-125" />
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* 6 — Huge apricot pill call to action */}
      <Container>
        <Link href={L("/plan")} className="flex items-center justify-center gap-4 rounded-full bg-apricot px-8 py-10 transition-colors hover:bg-apricot-2 sm:py-14">
          <span className="h-4 w-4 shrink-0 rounded-full bg-navy sm:h-5 sm:w-5" aria-hidden />
          <span className="display text-[2.4rem] sm:text-[4.4rem] lg:text-[5.4rem]">{x.start}</span>
        </Link>
      </Container>

      {/* 7 — Marquee of professionals, on a mist panel */}
      {vendors.length > 0 && (
        <section className="py-24 sm:py-36" aria-labelledby="pros">
          <Container>
            <div className="overflow-hidden rounded-[30px] bg-mist py-12 sm:rounded-[40px] sm:py-16">
              <div className="flex flex-col gap-6 px-8 sm:flex-row sm:items-end sm:justify-between sm:px-14">
                <h2 id="pros" className="display max-w-xl text-[2.2rem] sm:text-[3rem]">{x.hireSub}</h2>
                <DotLink href={L("/discover?type=services")}>{x.marketCta}</DotLink>
              </div>
              <div className="mt-10 space-y-3" dir="ltr">
                {rows.map((row, r) => (
                  <div key={r} className="flex overflow-hidden">
                    <ul className={cn("flex shrink-0 gap-3 pe-3", r === 0 ? "marquee" : "marquee-rev")}>
                      {[...row, ...row].map((v, i) => {
                        const ph = v.cover ?? (v.isDemo ? slotPhoto(`vendor.${v.slug}`) : undefined);
                        const cat = categories.find((c) => c.slug === v.category);
                        const copy = i >= row.length;
                        return (
                          <li key={`${v.slug}-${i}`} aria-hidden={copy || undefined}>
                            <Link href={L(`/vendors/${v.slug}`)} tabIndex={copy ? -1 : undefined} className="flex items-center gap-4 rounded-full bg-white py-2 pe-2 ps-6 transition-colors hover:bg-apricot">
                              <span className="whitespace-nowrap">
                                <span className="block text-sm font-medium">{v.name}</span>
                                <span className="block font-mono text-[0.68rem] uppercase tracking-wide text-ink-3">{cat?.name[locale]} · {cities.find((c) => c.slug === v.city)?.name}</span>
                              </span>
                              <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-mist-2">
                                {ph && <Image src={ph.src} alt="" fill sizes="48px" className="object-cover" />}
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </Container>
        </section>
      )}

      {/* 8 — Upcoming events as notched news cards */}
      {events.length > 0 && (
        <section className={cn("pb-24 sm:pb-36", vendors.length === 0 && "pt-24 sm:pt-36")} aria-labelledby="events">
          <Container>
            <SplitIntro id="events" title={x.ticketsSub} lead={x.ticketsCardBody} link={{ href: L("/events"), label: t.home.ctaEvents }} />
            <ul className="mt-14 grid gap-5 md:grid-cols-3">
              {events.map((e) => {
                const ph = e.cover ?? (e.isDemo ? slotPhoto(`event.${e.slug}`) : undefined);
                const { city } = eventCity(e);
                const kind = eventTypes.find((k) => k.slug === e.type)?.name[locale];
                return (
                  <li key={e.slug}>
                    <Link href={L(`/event/${e.slug}`)} className="group relative flex h-full flex-col overflow-hidden rounded-[30px] bg-mist p-3">
                      <div className="relative aspect-[4/3] overflow-hidden rounded-[22px]">
                        {ph ? <Image src={ph.src} alt={ph.alt} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" /> : <Plate className="absolute inset-0" />}
                      </div>
                      <div className="flex flex-1 flex-col p-4 pe-20">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[0.72rem] uppercase tracking-wide text-ink-3">{formatEventDate(e.start, city.timezone)}</span>
                          {kind && <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[0.66rem] uppercase tracking-wide">{kind}</span>}
                          {e.isDemo && <span className="rounded-full bg-apricot px-2.5 py-0.5 font-mono text-[0.66rem] uppercase tracking-wide">{t.common.sample}</span>}
                        </div>
                        <h3 className="display mt-3 text-[1.6rem] leading-[1.1]">{e.title}</h3>
                        <p className="mt-2 text-sm text-ink-3">{e.venueName}, {city.name}</p>
                      </div>
                      <Notch size={64} radius={22} dot="h-3.5 w-3.5" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Container>
        </section>
      )}

      {/* 9 — Guides */}
      <section className="pb-24 sm:pb-36" aria-labelledby="guides">
        <Container>
          <SplitIntro id="guides" title={x.guidesTitle} lead={x.guidesLead} link={{ href: L("/guides"), label: t.common.viewAll }} />
          <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {guides.slice(0, 4).map((g) => (
              <li key={g.slug}>
                <Link href={L(`/guides/${g.slug}`)} className="group relative flex h-full flex-col overflow-hidden rounded-[30px] bg-mist p-3">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-[22px]">
                    <Plate photo={slotPhoto(`guide.${g.slug}`)?.src} sizes="(min-width: 1024px) 25vw, 50vw" className="absolute inset-0" />
                  </div>
                  <div className="p-4 pe-16">
                    <span className="font-mono text-[0.72rem] uppercase tracking-wide text-ink-3">{g.kicker} · {g.readMinutes} min</span>
                    <h3 className="display mt-3 text-[1.35rem] leading-[1.15]">{g.title}</h3>
                  </div>
                  <Notch size={56} radius={20} dot="h-3 w-3" />
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* 10 — What's built in, as a slow marquee of chips */}
      <section aria-labelledby="built-in">
        <Container>
          <div className="overflow-hidden rounded-[30px] bg-mist py-10 sm:rounded-[40px]">
            <h2 id="built-in" className="eyebrow px-8 sm:px-14">{x.platformEyebrow}</h2>
            <div className="mt-6 flex overflow-hidden" dir="ltr">
              <ul className="marquee flex shrink-0 gap-3 pe-3">
                {[...trust, ...trust].map(([Icon, label], i) => (
                  <li key={i} aria-hidden={i >= trust.length || undefined} className="flex items-center gap-3 whitespace-nowrap rounded-full bg-white px-6 py-4 text-sm">
                    <Icon className="h-5 w-5" strokeWidth={1.5} aria-hidden /> {label}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Container>
      </section>

      {/* 11 — Apricot panel with a round photo cut-out */}
      <section className="py-24 sm:py-36" aria-labelledby="pocket">
        <Container>
          <div className="grid items-center gap-10 overflow-hidden rounded-[30px] bg-apricot p-8 sm:rounded-[40px] sm:p-14 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <h2 id="pocket" className="display text-[2.4rem] sm:text-[3.6rem]">{x.pocketTitle}</h2>
              <p className="mt-5 max-w-md leading-relaxed text-navy/80">{x.pocketBody}</p>
              <ul className="mt-7 flex flex-wrap gap-2">
                {[x.chipQr, x.chipTransfer, x.chipOffline].map((c) => (
                  <li key={c} className="rounded-full bg-white/60 px-4 py-2 font-mono text-[0.7rem] uppercase tracking-wide">{c}</li>
                ))}
              </ul>
              <DotLink href={L("/events")} className="mt-8">{t.home.ctaEvents}</DotLink>
            </div>
            <div className="relative mx-auto aspect-square w-full max-w-[440px] rounded-full bg-white p-3">
              <div className="relative h-full w-full overflow-hidden rounded-full">
                <SlotImage slot="home.pocket" sizes="440px" className="object-[50%_30%]" />
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* 12 — Join block: photo left, large paragraph right */}
      <section className="pb-24 sm:pb-36" aria-labelledby="join">
        <Container>
          <div className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[30px] sm:rounded-[40px]">
              <SlotImage slot="home.hire" sizes="(min-width: 768px) 50vw, 100vw" />
              <Notch size={88} radius={30} dot="h-6 w-6" />
            </div>
            <div>
              <p className="eyebrow">{t.how.vendors}</p>
              <h2 id="join" className="display mt-4 text-[2rem] leading-[1.15] sm:text-[2.8rem]">{x.hireBody}</h2>
              <p className="mt-5 max-w-md leading-relaxed text-ink-2">{x.proBest}</p>
              <div className="mt-8 flex flex-wrap gap-x-8 gap-y-4">
                <DotLink href={L("/become-a-vendor")}>{t.home.joinVendor}</DotLink>
                <DotLink href={L("/organise")}>{t.home.joinOrganiser}</DotLink>
              </div>
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
}
