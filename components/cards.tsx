import Link from "next/link";
import { ArrowUpRight, Clock, MapPin } from "lucide-react";
import { getCategory } from "@/config/categories";
import type { PublicEvent, Vendor } from "@/content/types";
import { localePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { availability, eventCity, lowestPrice, vendorCity } from "@/lib/data";
import { formatDateParts, formatEventDate, formatEventTime } from "@/lib/dates";
import { ticketPrice } from "@/lib/fees";
import { formatMoney } from "@/lib/money";
import { Plate } from "./plate";
import { Badge } from "./ui";

export const intlLocale = (locale: Locale, country: string) => `${locale}-${country}`;

export function VendorCard({ vendor, locale, t }: { vendor: Vendor; locale: Locale; t: Dictionary }) {
  const { city, country } = vendorCity(vendor);
  const category = getCategory(vendor.category);
  const href = localePath(locale, `/vendors/${vendor.slug}`);
  return (
    <article className="group relative flex flex-col">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-lg)]">
        <Plate motif={vendor.motif} tone={vendor.tone} seed={vendor.slug} className="h-full w-full transition-transform duration-700 ease-[var(--ease-out-soft)] group-hover:scale-[1.03]" />
        {vendor.isDemo && (
          <span className="absolute start-3 top-3">
            <Badge tone="sample">{t.common.sample}</Badge>
          </span>
        )}
      </div>
      <div className="mt-4 flex flex-1 flex-col">
        <p className="text-[0.78rem] font-semibold uppercase tracking-[0.08em] text-gold-text">{category?.name[locale]}</p>
        <h3 className="mt-1.5 text-lg font-semibold leading-snug text-charcoal">
          <Link href={href} className="after:absolute after:inset-0 focus-visible:outline-none">
            {vendor.name}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-ink-2">{vendor.tagline}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.8rem] text-ink-3">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" aria-hidden />
            {city.name}, {country.name}
          </span>
          <span>{t.common.newOnPlatform}</span>
        </div>
        {vendor.fromPrice !== undefined && (
          <p className="mt-3 text-sm text-ink-2">
            {t.common.from}{" "}
            <span className="tabular font-semibold text-charcoal">{formatMoney({ amount: vendor.fromPrice, currency: vendor.currency }, intlLocale(locale, country.code))}</span>
            {vendor.priceUnit && <span className="text-ink-3"> · {vendor.priceUnit}</span>}
          </p>
        )}
      </div>
    </article>
  );
}

export function EventCard({ event, locale, t, size = "md" }: { event: PublicEvent; locale: Locale; t: Dictionary; size?: "md" | "lg" }) {
  const { city, country } = eventCity(event);
  const href = localePath(locale, `/event/${event.slug}`);
  const il = intlLocale(locale, country.code);
  const parts = formatDateParts(event.start, city.timezone, il);
  const min = lowestPrice(event);
  const allIn = ticketPrice({ amount: min, currency: event.currency }, event.feeModel).allIn;
  const soldOut = event.ticketTypes.every((tt) => availability(tt) === "sold_out");
  const fewLeft = !soldOut && event.ticketTypes.some((tt) => availability(tt) === "few_left");
  return (
    <article className="group relative flex flex-col">
      <div className={size === "lg" ? "relative aspect-[16/10] overflow-hidden rounded-[var(--radius-lg)]" : "relative aspect-[4/3] overflow-hidden rounded-[var(--radius-lg)]"}>
        <Plate motif={event.motif} tone={event.tone} seed={event.slug} className="h-full w-full transition-transform duration-700 ease-[var(--ease-out-soft)] group-hover:scale-[1.03]" />
        <div className="absolute start-3 top-3 flex gap-2">
          {event.isDemo && <Badge tone="sample">{t.common.sample}</Badge>}
          {soldOut && <Badge tone="dark">{t.common.soldOut}</Badge>}
          {fewLeft && <Badge tone="dark">{t.common.fewLeft}</Badge>}
        </div>
        <div className="absolute bottom-3 end-3 flex min-w-14 flex-col items-center rounded-[var(--radius-md)] bg-ivory px-2.5 py-1.5 text-center shadow-sm">
          <span className="text-[0.65rem] font-semibold uppercase tracking-wider text-terracotta">{parts.month}</span>
          <span className="display text-2xl leading-none">{parts.day}</span>
        </div>
      </div>
      <div className="mt-4 flex flex-1 flex-col">
        <p className="text-[0.78rem] font-semibold uppercase tracking-[0.08em] text-gold-text">
          {city.name} · {formatEventDate(event.start, city.timezone, il)}
        </p>
        <h3 className="mt-1.5 text-lg font-semibold leading-snug">
          <Link href={href} className="after:absolute after:inset-0 focus-visible:outline-none">
            {event.title}
          </Link>
        </h3>
        <p className="mt-1 text-sm text-ink-3">
          <Clock className="me-1 inline h-3.5 w-3.5 align-[-2px]" aria-hidden />
          {formatEventTime(event.start, city.timezone, il)} · {event.venueName}
        </p>
        <p className="mt-3 text-sm text-ink-2">
          {min === 0 ? (
            <span className="font-semibold text-charcoal">{t.common.free}</span>
          ) : (
            <>
              {t.common.from} <span className="tabular font-semibold text-charcoal">{formatMoney({ amount: allIn, currency: event.currency }, il)}</span>{" "}
              <span className="text-ink-3">{t.common.inclFees}</span>
            </>
          )}
        </p>
      </div>
    </article>
  );
}

export function TileLink({ href, title, sub, children, className }: { href: string; title: string; sub?: string; children?: React.ReactNode; className?: string }) {
  return (
    <Link href={href} className={"group relative flex flex-col overflow-hidden rounded-[var(--radius-lg)] " + (className ?? "")}>
      {children}
      <div className="flex items-start justify-between gap-3 pt-3">
        <div>
          <p className="font-semibold leading-snug text-charcoal">{title}</p>
          {sub && <p className="mt-0.5 line-clamp-2 text-sm text-ink-3">{sub}</p>}
        </div>
        <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-ink-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100" aria-hidden />
      </div>
    </Link>
  );
}
