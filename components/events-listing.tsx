import Link from "next/link";
import { DEMO_ENABLED } from "@/lib/demo";
import { eventTypes } from "@/config/occasions";
import { cities } from "@/config/markets";
import type { PublicEvent } from "@/content/types";
import type { Dictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import { EventCard } from "./cards";
import { ButtonLink, Container, EmptyState } from "./ui";
import { cn } from "@/lib/cn";

export function EventsListing({ events, locale, t, active }: { events: PublicEvent[]; locale: Locale; t: Dictionary; active?: string }) {
  const L = (p: string) => localePath(locale, p);
  const withEvents = new Set(events.map((e) => e.city));
  return (
    <Container className="py-10">
      <nav aria-label={t.nav.events} className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
        <Link href={L("/events")} className={cn("shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors", !active ? "bg-navy text-apricot" : "bg-mist text-navy hover:bg-apricot")}>{t.discover.all}</Link>
        {eventTypes.map((et) => (
          <Link key={et.slug} href={L(`/events/${et.slug}`)} aria-current={active === et.slug ? "page" : undefined} className={cn("shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors", active === et.slug ? "bg-navy text-apricot" : "bg-mist text-navy hover:bg-apricot")}>{et.name[locale]}</Link>
        ))}
      </nav>
      <div className="mt-10">
        {events.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{events.map((e) => <div key={e.slug} className="lift"><EventCard event={e} locale={locale} t={t} /></div>)}</div>
        ) : (
          <EmptyState title={t.discover.noResults} body={t.home.launchingBody} action={<span className="flex flex-wrap gap-3"><ButtonLink href={L("/sell-tickets")}>{t.home.joinOrganiser}</ButtonLink>{DEMO_ENABLED && <ButtonLink href={L("/demo#demo-events")} variant="secondary">{t.demo.teaserCta}</ButtonLink>}</span>} />
        )}
      </div>
      <div className="mt-20 bg-apricot p-8 sm:p-10">
        <h2 className="font-mono text-[0.75rem] uppercase tracking-[0.14em]">{t.nav.locations}</h2>
        <ul className="mt-5 flex flex-wrap gap-3">
          {cities.map((c) => (
            <li key={c.slug}><Link href={L(`/events/${c.slug}`)} className={cn("display inline-flex rounded-full px-5 py-2 text-xl transition-colors", withEvents.has(c.slug) ? "bg-navy text-white hover:bg-white hover:text-navy" : "bg-white/60 text-navy hover:bg-white")}>{c.name}</Link></li>
          ))}
        </ul>
      </div>
    </Container>
  );
}
