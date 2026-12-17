import Link from "next/link";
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
        <Link href={L("/events")} className={cn("shrink-0 rounded-full border px-4 py-2 text-sm font-semibold", !active ? "border-charcoal bg-charcoal text-ivory" : "border-sand hover:border-charcoal")}>{t.discover.all}</Link>
        {eventTypes.map((et) => (
          <Link key={et.slug} href={L(`/events/${et.slug}`)} aria-current={active === et.slug ? "page" : undefined} className={cn("shrink-0 rounded-full border px-4 py-2 text-sm font-semibold", active === et.slug ? "border-charcoal bg-charcoal text-ivory" : "border-sand hover:border-charcoal")}>{et.name[locale]}</Link>
        ))}
      </nav>
      <div className="mt-10">
        {events.length ? (
          <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{events.map((e) => <EventCard key={e.slug} event={e} locale={locale} t={t} />)}</div>
        ) : (
          <EmptyState title={t.discover.noResults} body={t.home.launchingBody} action={<ButtonLink href={L("/organise")}>{t.home.joinOrganiser}</ButtonLink>} />
        )}
      </div>
      <div className="mt-16 border-t border-sand pt-10">
        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink-3">{t.nav.locations}</h2>
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {cities.map((c) => (
            <li key={c.slug}><Link href={L(`/events/${c.slug}`)} className={cn("hover:text-charcoal hover:underline underline-offset-4", withEvents.has(c.slug) ? "text-charcoal" : "text-ink-3")}>{c.name}</Link></li>
          ))}
        </ul>
      </div>
    </Container>
  );
}
