import type { Metadata } from "next";
import { preload } from "react-dom";
import { homeSeo } from "@/content/home-seo";
import { JsonLd } from "@/components/json-ld";
import { faqLd } from "@/lib/seo";
import { eventPath, vendorPath } from "@/lib/urls";
import Image from "next/image";
import Link from "next/link";
import { categories } from "@/config/categories";
import { cities, cityCountry } from "@/config/markets";
import { eventTypes, occasions } from "@/config/occasions";
import { guides } from "@/content/guides";
import { HeroSearch } from "@/components/hero-search";
import { Collage } from "@/components/collage";
import { Countdown } from "@/components/countdown";
import { countdownLabels } from "@/components/cards";
import { Festoon } from "@/components/festoon";
import { HeroReel } from "@/components/hero-reel";
import { heroClips } from "@/config/hero-videos";
import { DEMO_ENABLED } from "@/lib/demo";
import { Wordmark } from "@/components/brand";
import { Plate } from "@/components/plate";
import { Container } from "@/components/ui";
import { eventCity, isPast, listEvents, listVendors, withSponsoredEvents, withSponsoredVendors } from "@/lib/data";
import { formatEventDate } from "@/lib/dates";
import { pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";
import { cn } from "@/lib/cn";
import { slotPhoto } from "@/config/photos";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { locale } = await resolveLocale(params);
  const h = homeSeo[locale === "sw" ? "sw" : "en"];
  return { ...pageMetadata({ title: h.title, description: h.description, path: "/", locale }), title: { absolute: h.title } };
}

/** A section's own photo (config/photos.ts), or a plain brand panel until it has one. */
function SlotImage({ slot, sizes, className, priority }: { slot: string; sizes: string; className?: string; priority?: boolean }) {
  const ph = slotPhoto(slot);
  return ph
    ? <Image src={ph.src} alt={ph.alt} fill priority={priority} sizes={sizes} className={cn("object-cover", className)} />
    : <Plate className="absolute inset-0" />;
}

function Pill({ href, children, tone = "saffron", className }: { href: string; children: React.ReactNode; tone?: "saffron" | "navy" | "white"; className?: string }) {
  const tones = {
    saffron: "bg-apricot text-navy hover:bg-white",
    navy: "bg-navy text-white hover:bg-apricot hover:text-navy",
    white: "bg-white text-navy hover:bg-apricot",
  };
  return (
    <Link href={href} className={cn("inline-flex items-center rounded-full px-7 py-3.5 text-sm font-semibold uppercase tracking-[0.08em] transition-colors", tones[tone], className)}>
      {children}
    </Link>
  );
}

/** Shown where real listings will appear, until they do: a way into the Demo section. */
function DemoTeaser({ title, body, cta, href, light }: { title: string; body: string; cta: string; href: string; light?: boolean }) {
  return (
    <section className={cn("cv-auto relative overflow-hidden py-20 text-center sm:py-24", light ? "bg-mist text-navy" : "paper bg-apricot text-navy")}>
      <Container className="relative max-w-3xl">
        <h2 className="display caps text-[1.8rem] leading-none min-[400px]:text-[2.2rem] sm:text-[3.2rem]">{title}</h2>
        <p className={cn("mx-auto mt-5 max-w-xl leading-relaxed", light ? "text-ink-2" : "text-navy/85")}>{body}</p>
        {DEMO_ENABLED && <Pill href={href} tone="navy" className="mt-8">{cta}</Pill>}
      </Container>
    </section>
  );
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { locale, t, L } = await resolveLocale(params);
  const x = t.landing;
  const h = homeSeo[locale === "sw" ? "sw" : "en"];
  // The hero's first still is the largest thing on the first screen: fetch it before anything else.
  const firstStill = heroClips[0]?.poster.replace(/\.jpg$/, "");
  if (firstStill) preload(`${firstStill}-1280.webp`, { as: "image", fetchPriority: "high", imageSrcSet: `${firstStill}-800.webp 800w, ${firstStill}-1280.webp 1280w`, imageSizes: "100vw" });
  const vendors = (await withSponsoredVendors(await listVendors({}), "home")).slice(0, 8);
  const events = (await withSponsoredEvents((await listEvents({})).filter((e) => !isPast(e)), "home")).slice(0, 8);
  const now = Date.now();

  return (
    <div className="bg-white text-navy">
      {/* 1 — Poster hero: cut-paper collage, huge caps title, three info columns */}
      <section aria-labelledby="hero-title" className="paper relative overflow-hidden bg-navy text-white">
        {heroClips.length > 0 ? (
          <>
            <HeroReel clips={heroClips} locale={locale} />
            {/* Tint for legible text: darker at the centre line, clear at the edges. */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(14,26,59,0.62)_0%,rgba(14,26,59,0.38)_55%,rgba(14,26,59,0.18)_100%)]" aria-hidden />
            <Collage variant="hero" sheer leaves={false} />
          </>
        ) : (
          <Collage variant="hero" sheer leaves={false} />
        )}
        <Container className="relative flex min-h-[640px] flex-col items-center justify-center py-24 text-center sm:min-h-[720px]">
          <h1 id="hero-title">
            {/* What the site is, in the words people search for, then the poster line. */}
            <span className="eyebrow block !text-apricot [text-shadow:0_1px_12px_rgba(14,26,59,0.7)]">{h.h1Lead}</span>
            <span className="display caps mt-6 block [text-shadow:0_2px_24px_rgba(14,26,59,0.55)] text-[3.2rem] leading-[0.95] text-white min-[420px]:text-[3.8rem] sm:text-[6rem] lg:text-[8rem]">
              {x.posterA}<br /><span className="text-apricot">{x.posterB}</span>
            </span>
          </h1>
          <p className="mx-auto mt-7 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
            {occasions.slice(0, 6).map((o) => o.name[locale]).join(" • ")}
          </p>
          <dl className="relative z-10 mt-12 grid w-full max-w-3xl grid-cols-1 border-t border-white/40 bg-navy/70 pb-2 pt-6 text-center backdrop-blur-sm sm:grid-cols-3">
            {[[x.infoWhereLabel, x.infoWhere], [x.infoWhatLabel, x.infoWhat], [x.infoPayLabel, x.infoPay]].map(([k, v]) => (
              <div key={k} className="py-2">
                <dt className="eyebrow !text-white/60">{k}</dt>
                <dd className="display caps mt-1 text-xl text-white sm:text-2xl">{v}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      {/* 2 — Intro on white: big wordmark, two short paragraphs, the search */}
      <section aria-labelledby="intro" className="py-20 sm:py-28">
        <Container className="max-w-4xl text-center">
          <h2 id="intro" className="sr-only">{x.introTitle}</h2>
          <Wordmark className="mx-auto h-auto w-full max-w-[600px] text-navy" />
          <p className="mx-auto mt-10 max-w-2xl text-lg leading-relaxed text-ink-2 sm:text-xl">{x.introLead1}</p>
          <p className="mx-auto mt-5 max-w-2xl leading-relaxed text-ink-2">{x.introLead2}</p>
        </Container>
        <Container className="mt-12">
          <div className="border-2 border-navy bg-white p-4 sm:p-6">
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

      {/* 3 — Full-bleed photo with a centred title */}
      <section aria-labelledby="market" className="cv-auto relative">
        <div className="relative flex min-h-[560px] items-center justify-center sm:min-h-[680px]">
          <SlotImage slot="home.sell" sizes="100vw" />
          <div className="absolute inset-0 bg-navy/55" aria-hidden />
          <div className="relative w-full px-5 text-center text-white">
            <p className="eyebrow !text-apricot">{x.marketEyebrow}</p>
            <h2 id="market" className="display caps mx-auto mt-4 max-w-4xl text-[2.1rem] leading-none [overflow-wrap:anywhere] min-[400px]:text-[2.6rem] sm:text-[4.6rem]">{x.marketTitle}</h2>
            <p className="mx-auto mt-5 max-w-xl leading-relaxed text-white/85">{x.marketLead}</p>
            <Pill href={L("/discover?type=services")} className="mt-8">{x.marketCta}</Pill>
          </div>
        </div>
      </section>

      {/* 4 — On sale: event titles set huge, in two columns, like a line-up */}
      {events.length > 0 ? (
        <section aria-labelledby="lineup" className="cv-auto paper confetti relative overflow-hidden bg-navy py-24 text-white sm:py-32">
          <Festoon swags={5} />
          <Collage variant="band" />
          <Container className="relative">
            <h2 id="lineup" className="eyebrow text-center !text-apricot">{x.onSale}</h2>
            <ul className="mx-auto mt-12 grid max-w-5xl gap-x-12 gap-y-10 text-center md:grid-cols-2">
              {events.map((e) => {
                const { city } = eventCity(e);
                return (
                  <li key={e.slug}>
                    <Link href={L(eventPath(e))} className="group block">
                      <span className="display caps block text-[1.6rem] leading-[1.02] transition-colors group-hover:text-apricot min-[400px]:text-[1.9rem] sm:text-[2.6rem]">{e.title}</span>
                      <span className="mt-2 block text-sm text-white/80">
                        {e.venueName} · {city.name} · {formatEventDate(e.start, city.timezone)}
                      </span>
                    </Link>
                    <Countdown to={e.start} renderedAt={now} labels={countdownLabels(t)} className="mt-3 justify-center" />
                  </li>
                );
              })}
            </ul>
            <div className="mt-14 text-center"><Pill href={L("/events")}>{t.home.ctaEvents}</Pill></div>
          </Container>
        </section>
      ) : (
        <DemoTeaser title={t.demo.teaserTitle} body={t.demo.teaserBody} cta={t.demo.teaserCta} href={L("/demo")} />
      )}

      {/* 5 — Occasions as square photo tiles on saffron */}
      <section aria-labelledby="celebrate" className="cv-auto paper confetti bg-navy py-24 text-white sm:py-32">
        <Container>
          <h2 id="celebrate" className="display caps mx-auto max-w-3xl text-center text-[1.8rem] leading-none min-[400px]:text-[2.4rem] sm:text-[3.8rem]">{x.celebrateTitle}</h2>
          <p className="mx-auto mt-5 max-w-xl text-center leading-relaxed text-white/80">{x.celebrateLead}</p>
          <ul className="mt-14 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {occasions.map((o) => (
              <li key={o.slug}>
                <Link href={L(`/plan?occasion=${o.slug}`)} className="group block">
                  <div className="relative aspect-square overflow-hidden bg-navy ring-2 ring-white/10 transition-shadow group-hover:ring-apricot">
                    <div className="absolute inset-0 transition-transform duration-700 group-hover:scale-[1.05]">
                      <SlotImage slot={`occasion.${o.slug}`} sizes="(min-width: 1024px) 25vw, 50vw" />
                    </div>
                  </div>
                  <h3 className="display caps mt-4 text-center text-base leading-tight text-white transition-colors group-hover:text-apricot min-[400px]:text-lg sm:text-xl">{o.name[locale]}</h3>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* 6 — Plan and venues, two plain photo panels */}
      <section aria-labelledby="plan" className="cv-auto py-24 sm:py-32">
        <Container>
          <h2 id="plan" className="display caps text-center text-[1.8rem] leading-none min-[400px]:text-[2.4rem] sm:text-[3.6rem]">{x.introTitle}</h2>
          <div className="mt-14 grid gap-6 md:grid-cols-2">
            {[
              { slot: "home.plan", title: t.home.ctaPlan, body: x.planBody, href: L("/plan") },
              { slot: "home.venues", title: t.nav.venues, body: x.venuesBody, href: L("/venues") },
            ].map((c) => (
              <Link key={c.slot} href={c.href} className="group block bg-navy text-white">
                <div className="relative aspect-[4/3] overflow-hidden">
                  <div className="absolute inset-0 transition-transform duration-700 group-hover:scale-[1.04]"><SlotImage slot={c.slot} sizes="(min-width: 768px) 50vw, 100vw" /></div>
                </div>
                <div className="p-8 text-center sm:p-10">
                  <h3 className="display caps text-[1.8rem] text-apricot sm:text-[2.2rem]">{c.title}</h3>
                  <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-white/80">{c.body}</p>
                </div>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      {/* 7 — Professionals as square cards */}
      {vendors.length > 0 ? (
        <section aria-labelledby="pros" className="cv-auto bg-mist py-24 sm:py-32">
          <Container>
            <h2 id="pros" className="display caps text-center text-[1.8rem] leading-none min-[400px]:text-[2.4rem] sm:text-[3.6rem]">{x.hireSub}</h2>
            <p className="mx-auto mt-5 max-w-xl text-center leading-relaxed text-ink-2">{x.hireBody}</p>
            <ul className="mt-14 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {vendors.map((v) => {
                const ph = v.cover ?? (v.isDemo ? slotPhoto(`vendor.${v.slug}`) : undefined);
                const cat = categories.find((c) => c.slug === v.category);
                return (
                  <li key={v.slug}>
                    <Link href={L(vendorPath(v))} className="group block bg-white">
                      <div className="relative aspect-square overflow-hidden bg-navy">
                        {ph ? <Image src={ph.src} alt={ph.alt ?? v.name} fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.05]" /> : <Plate className="absolute inset-0" />}
                      </div>
                      <div className="p-4 sm:p-5">
                        <p className="eyebrow">{cat?.name[locale]} · {cities.find((c) => c.slug === v.city)?.name}</p>
                        <h3 className="mt-2 font-semibold leading-snug">{v.name}</h3>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mt-14 text-center"><Pill href={L("/discover?type=services")} tone="navy">{x.marketCta}</Pill></div>
          </Container>
        </section>
      ) : (
        <DemoTeaser title={t.demo.prosTeaserTitle} body={t.demo.prosTeaserBody} cta={t.demo.teaserCta} href={L("/demo#demo-pros")} light />
      )}

      {/* 8 — Full-bleed pocket photo */}
      <section aria-labelledby="pocket" className="cv-auto relative">
        <div className="relative flex min-h-[520px] items-center justify-center sm:min-h-[620px]">
          <SlotImage slot="home.pocket" sizes="100vw" className="object-[50%_30%]" />
          <div className="absolute inset-0 bg-navy/55" aria-hidden />
          <div className="relative w-full px-5 text-center text-white">
            <h2 id="pocket" className="display caps mx-auto max-w-3xl text-[2.1rem] leading-none min-[400px]:text-[2.6rem] sm:text-[4.4rem]">{x.pocketTitle}</h2>
            <p className="mx-auto mt-5 max-w-lg leading-relaxed text-white/85">{x.pocketBody}</p>
            <Pill href={L("/events")} className="mt-8">{t.home.ctaEvents}</Pill>
          </div>
        </div>
      </section>

      {/* 9 — Guides as a plain text list */}
      <section aria-labelledby="guides" className="cv-auto py-24 sm:py-32">
        <Container className="max-w-4xl">
          <h2 id="guides" className="display caps text-center text-[1.8rem] leading-none min-[400px]:text-[2.4rem] sm:text-[3.4rem]">{x.guidesTitle}</h2>
          <ul className="mt-12 border-t-2 border-navy">
            {guides.slice(0, 5).map((g) => (
              <li key={g.slug} className="border-b border-navy/20">
                <Link href={L(`/guides/${g.slug}`)} className="group flex flex-col gap-1 py-6 sm:flex-row sm:items-baseline sm:justify-between sm:gap-8">
                  <span className="text-lg font-semibold transition-colors group-hover:text-apricot-deep sm:text-xl">{g.title}</span>
                  <span className="shrink-0 text-sm text-ink-3">{g.kicker} · {g.readMinutes} min</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-10 text-center"><Link href={L("/guides")} className="dot-link">{t.common.viewAll}</Link></div>
        </Container>
      </section>

      {/* 10 — Welcome line, on saffron */}
      <section aria-labelledby="welcome" className="cv-auto paper bg-apricot py-20 text-center sm:py-28">
        <Container className="max-w-4xl">
          <h2 id="welcome" className="display caps text-[1.7rem] leading-[1.05] min-[400px]:text-[2.1rem] sm:text-[3.4rem]">{x.welcomeLine}</h2>
        </Container>
      </section>

      {/* Questions and popular searches: answers people look for, and links to the pages that answer them. */}
      <section aria-labelledby="home-faq" className="cv-auto bg-mist py-24 sm:py-32">
        <JsonLd data={faqLd(h.faqs.map(([q, a]) => ({ q: q!, a: a! })))} />
        <Container className="grid gap-14 lg:grid-cols-[1fr_380px]">
          <div>
            <h2 id="home-faq" className="display caps text-[1.8rem] leading-none min-[400px]:text-[2.2rem] sm:text-[3.2rem]">{h.faqTitle}</h2>
            <div className="mt-8 border-t-2 border-navy">
              {h.faqs.map(([q, a]) => (
                <details key={q} className="group border-b border-navy/20 py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold">
                    {q}<span className="text-xl transition-transform group-open:rotate-45" aria-hidden>+</span>
                  </summary>
                  <p className="mt-3 leading-relaxed text-ink-2">{a}</p>
                </details>
              ))}
            </div>
          </div>
          <nav aria-labelledby="popular">
            <h2 id="popular" className="eyebrow">{h.popularTitle}</h2>
            <ul className="mt-5 flex flex-wrap gap-2">
              {h.popular.map(([label, href]) => (
                <li key={href}><Link href={L(href!)} className="inline-flex rounded-full border-2 border-navy bg-white px-4 py-2 text-sm font-semibold hover:bg-navy hover:text-white">{label}</Link></li>
              ))}
            </ul>
          </nav>
        </Container>
      </section>

      {/* 11 — Join: photo and text, square */}
      <section aria-labelledby="join" className="cv-auto py-24 sm:py-32">
        <Container>
          <div className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
            <div className="relative aspect-[4/5] overflow-hidden bg-navy">
              <SlotImage slot="home.hire" sizes="(min-width: 768px) 50vw, 100vw" />
            </div>
            <div>
              <p className="eyebrow">{t.how.vendors}</p>
              <h2 id="join" className="display caps mt-4 text-[1.8rem] leading-none min-[400px]:text-[2.2rem] sm:text-[3.2rem]">{t.nav.listBusiness}</h2>
              <p className="mt-5 max-w-md leading-relaxed text-ink-2">{x.joinBody}</p>
              <p className="mt-4 max-w-md leading-relaxed text-ink-2">{x.ticketsBody}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Pill href={L("/become-a-vendor")} tone="navy">{t.home.joinVendor}</Pill>
                <Pill href={L("/sell-tickets")}>{t.home.joinOrganiser}</Pill>
              </div>
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
}
