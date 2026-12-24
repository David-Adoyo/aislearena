import type { Metadata } from "next";
import { vendorPath } from "@/lib/urls";
import Link from "next/link";
import { getCategory } from "@/config/categories";
import { cities, cityCountry, getCity } from "@/config/markets";
import { listVendors } from "@/lib/data";
import { formatMoney, toMinor } from "@/lib/money";
import { pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";
import { Badge, Breadcrumbs, ButtonLink, Container, PageHero, buttonClass } from "@/components/ui";
import { parsePrompt, plan, type CandidateListing } from "@/modules/ai/planner";

const examples = [
  "Wedding in Nairobi for 250 guests, budget KSh 2.5 million",
  "Birthday party in Lagos for 60 people",
  "Conference in Dubai, 400 attendees",
];

export async function generateMetadata({ params, searchParams }: PageProps<"/[lang]/plan/assistant">): Promise<Metadata> {
  const { locale } = await resolveLocale(params);
  const sp = await searchParams;
  return pageMetadata({
    title: "Planning assistant — budget split and matching professionals",
    description: "Describe your event in a sentence and get an indicative budget split and professionals who serve your city, drawn only from listings on Aisle & Arena.",
    path: "/plan/assistant",
    locale,
    translated: false,
    // Result pages are personal and endless; only the empty form is indexable.
    noindex: Boolean(sp.brief),
  });
}

export default async function AssistantPage({ params, searchParams }: PageProps<"/[lang]/plan/assistant">) {
  const { locale, t, L } = await resolveLocale(params);
  const sp = await searchParams;
  const brief = typeof sp.brief === "string" ? sp.brief.slice(0, 300) : "";

  let result: ReturnType<typeof plan> | null = null;
  let currency = "KES";
  let parsed: ReturnType<typeof parsePrompt> = {};
  if (brief) {
    parsed = parsePrompt(brief, cities.map((c) => ({ slug: c.slug, name: c.name })));
    const city = getCity(parsed.city);
    currency = city ? cityCountry(city).currency : "KES";
    const budget = parsed.budget !== undefined ? toMinor(parsed.budget / 100, currency) : undefined;
    const listings: CandidateListing[] = (await listVendors()).map((v) => ({
      id: v.slug, name: v.name, category: v.category, city: v.city, serviceAreas: v.serviceAreas,
      fromPrice: v.fromPrice ?? null, currency: v.currency, capacity: v.venue?.standing ?? null,
      verified: false, // verification is only shown once it comes from the database
      href: L(vendorPath(v)),
    }));
    result = plan({ occasion: parsed.occasion ?? "wedding", city: parsed.city, guests: parsed.guests, budget, currency, text: brief }, listings);
  }
  const money = (amount: number) => formatMoney({ amount, currency }, locale);
  const cityName = getCity(parsed.city)?.name;

  return (
    <>
      <PageHero
        eyebrow="Planning assistant"
        title="Describe your event in one sentence"
        lead="We split your budget using general guidance and suggest professionals listed on Aisle & Arena who serve your city. We never invent prices, availability or reviews."
        crumbs={<Breadcrumbs items={[{ name: t.common.home, href: L("/") }, { name: t.nav.plan, href: L("/plan") }, { name: "Assistant" }]} />}
      />
      <Container className="py-12">
        <form method="get" className="rounded-3xl border border-sand bg-white p-6 sm:p-8">
          <label htmlFor="brief" className="block font-display text-lg font-semibold text-navy">Your event</label>
          <textarea
            id="brief" name="brief" defaultValue={brief} required maxLength={300} rows={3}
            placeholder={examples[0]}
            className="mt-3 w-full rounded-2xl border-2 border-sand bg-white px-4 py-3 text-charcoal focus:border-navy focus:outline-none"
          />
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="submit" className={buttonClass("primary")}>Plan it</button>
            <span className="text-sm text-ink-3">Try:</span>
            {examples.map((e) => (
              <Link key={e} href={`${L("/plan/assistant")}?brief=${encodeURIComponent(e)}`} prefetch={false} className="rounded-full border border-sand px-3 py-1 text-sm text-ink-2 hover:border-navy hover:text-navy">{e}</Link>
            ))}
          </div>
        </form>

        {result && (
          <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.4fr]">
            <section aria-labelledby="split" className="rounded-3xl bg-navy p-6 text-white sm:p-8">
              <h2 id="split" className="font-display text-xl font-semibold">Budget split</h2>
              <p className="mt-2 text-sm text-white/75">
                {result.occasion[0]!.toUpperCase() + result.occasion.slice(1)}
                {cityName ? ` in ${cityName}` : ""}
                {parsed.guests ? ` · ${parsed.guests} guests` : ""}
              </p>
              <ul className="mt-6 space-y-3">
                {result.budgetSplit.map((s) => (
                  <li key={s.label} className="flex items-baseline justify-between gap-4 border-b border-white/15 pb-3">
                    <span>{s.label}</span>
                    <span className="text-right font-bold">{s.pct}%{s.amount !== null && <span className="block text-sm font-normal text-apricot">{money(s.amount)}</span>}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-xs text-white/70">{result.budgetNote}</p>
              {!parsed.budget && <p className="mt-2 text-xs text-white/70">Add a budget (for example “budget KSh 1.5 million”) to see amounts.</p>}
            </section>

            <section aria-labelledby="matches">
              <h2 id="matches" className="font-display text-xl font-semibold text-navy">Professionals to ask for quotes</h2>
              {result.matches.length === 0 ? (
                <p className="mt-4 text-ink-2">
                  No listed professionals match yet{cityName ? ` in ${cityName}` : ""}. Browse <Link className="font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy underline" href={L("/discover")}>all services</Link> or name a city in your sentence.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {result.matches.map((m) => (
                    <li key={m.listing.id} className="rounded-2xl border border-sand bg-white p-5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={m.listing.href} className="font-bold text-navy hover:underline">{m.listing.name}</Link>
                        <Badge>{getCategory(m.listing.category)?.name[locale] ?? m.listing.category}</Badge>
                      </div>
                      <p className="mt-2 text-sm text-ink-2">{m.reasons.join(" · ")}</p>
                      {m.listing.fromPrice != null && <p className="mt-1 text-sm text-ink-3">From {formatMoney({ amount: m.listing.fromPrice, currency: m.listing.currency }, locale)}</p>}
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-4 text-xs text-ink-3">{result.disclaimer} Listings marked Sample are examples for review only.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <ButtonLink href={L("/plan")} variant="secondary">Open the full planner</ButtonLink>
                <ButtonLink href={L("/account/events/new")} variant="secondary">Save as an event</ButtonLink>
              </div>
            </section>
          </div>
        )}
      </Container>
    </>
  );
}
