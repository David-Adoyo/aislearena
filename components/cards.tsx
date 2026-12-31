import Image from "next/image";
import { eventPath, vendorPath } from "@/lib/urls";
import Link from "next/link";
import { ArrowUpRight, Clock, MapPin } from "lucide-react";
import { getCategory } from "@/config/categories";
import type { PublicEvent, Vendor } from "@/content/types";
import { localePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { availability, eventCity, lowestPrice, vendorCity } from "@/lib/data";
import { formatEventDate, formatEventTime } from "@/lib/dates";
import { ticketPrice } from "@/lib/fees";
import { formatMoney } from "@/lib/money";
import { slotPhoto } from "@/config/photos";
import { Plate } from "./plate";
import { Badge } from "./ui";
import { Countdown } from "./countdown";

export const intlLocale = (locale: Locale, country: string) => `${locale}-${country}`;

const cardFrame = "relative overflow-hidden rounded-[var(--radius-lg)] bg-navy text-white";
const zoom = "h-full w-full transition-transform duration-700 ease-[var(--ease-out-soft)] group-hover:scale-[1.04]";

export function VendorCard({ vendor, locale, t }: { vendor: Vendor; locale: Locale; t: Dictionary }) {
  const { city, country } = vendorCity(vendor);
  const category = getCategory(vendor.category);
  const href = localePath(locale, vendorPath(vendor));
  return (
    <article className={`group ${cardFrame} aspect-[4/5]`}>
      {/* Sample listings have their own generated photo; real listings show only what they upload. */}
      <Plate photo={(vendor.cover ?? (vendor.isDemo ? slotPhoto(`vendor.${vendor.slug}`) : undefined))?.src} motif={vendor.motif} tone={vendor.tone} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className={`absolute inset-0 ${zoom}`} />
      <div className="photo-fade absolute inset-0" aria-hidden />
      {(vendor.isDemo || vendor.sponsored || vendor.verified) && (
        <span className="absolute start-5 top-5 flex flex-wrap gap-2">
          {vendor.sponsored && <Badge tone="dark">{t.common.sponsored}</Badge>}
          {vendor.verified && <span className="inline-flex items-center rounded-full bg-apricot px-2.5 py-0.5 text-[0.72rem] font-semibold text-navy">✓ {t.vendor.verifiedBusiness}</span>}
          {vendor.isDemo && <Badge tone="sample">{t.common.sample}</Badge>}
        </span>
      )}
      <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
        <p className="text-[0.78rem] font-medium text-apricot">{category?.name[locale]}</p>
        <h3 className="mt-1 text-lg font-semibold leading-tight">
          <Link href={href} className="after:absolute after:inset-0 focus-visible:outline-none">
            {vendor.name}
          </Link>
        </h3>
        <p className="mt-1.5 flex items-center gap-1 text-sm text-white/85">
          <MapPin className="h-3.5 w-3.5" aria-hidden />
          {city.name}, {country.name}
        </p>
        {vendor.rating && (
          <p className="mt-1 text-sm text-white/85"><span className="text-apricot" aria-hidden>★</span> <span className="font-bold text-white">{vendor.rating.avg.toFixed(1)}</span> <span className="sr-only">/ 5,</span> ({vendor.rating.count} {t.vendor.reviewCount})</p>
        )}
        {vendor.fromPrice !== undefined && (
          <p className="mt-1 text-sm text-white/85">
            {t.common.from}{" "}
            <span className="tabular font-bold text-white">{formatMoney({ amount: vendor.fromPrice, currency: vendor.currency }, intlLocale(locale, country.code))}</span>
            {vendor.priceUnit && <span> · {vendor.priceUnit}</span>}
          </p>
        )}
      </div>
    </article>
  );
}

export const countdownLabels = (t: Dictionary) => ({ days: t.common.days, hours: t.common.hours, minutes: t.common.minutes, live: t.common.live, label: t.common.countdownLabel });

export function EventCard({ event, locale, t, size = "md" }: { event: PublicEvent; locale: Locale; t: Dictionary; size?: "md" | "lg" }) {
  const { city, country } = eventCity(event);
  const href = localePath(locale, eventPath(event));
  const il = intlLocale(locale, country.code);
  const min = lowestPrice(event);
  const allIn = ticketPrice({ amount: min, currency: event.currency }, event.feeModel, event.feePct).allIn;
  const soldOut = event.ticketTypes.every((tt) => availability(tt) === "sold_out");
  const fewLeft = !soldOut && event.ticketTypes.some((tt) => availability(tt) === "few_left");
  return (
    <article className={`group ${cardFrame} ${size === "lg" ? "aspect-[16/10]" : "aspect-[4/5]"}`}>
      <Plate photo={(event.cover ?? (event.isDemo ? slotPhoto(`event.${event.slug}`) : undefined))?.src} motif={event.motif} tone={event.tone} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className={`absolute inset-0 ${zoom}`} />
      <div className="photo-fade absolute inset-0" aria-hidden />
      <div className="absolute start-5 top-5 flex flex-wrap gap-2">
        {event.sponsored && <Badge tone="dark">{t.common.sponsored}</Badge>}
        {event.isDemo && <Badge tone="sample">{t.common.sample}</Badge>}
        {soldOut && <Badge tone="dark">{t.common.soldOut}</Badge>}
        {fewLeft && <Badge tone="dark">{t.common.fewLeft}</Badge>}
      </div>
      <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
        <Countdown to={event.start} renderedAt={Date.now()} labels={countdownLabels(t)} className="mb-3" />
        <p className="text-sm text-white/90">
          <MapPin className="me-1 inline h-3.5 w-3.5 align-[-2px]" aria-hidden />
          {city.name} · {formatEventDate(event.start, city.timezone, il)}
        </p>
        <h3 className="mt-1 text-lg font-semibold leading-tight">
          <Link href={href} className="after:absolute after:inset-0 focus-visible:outline-none">
            {event.title}
          </Link>
        </h3>
        <p className="mt-1.5 text-sm text-white/85">
          <Clock className="me-1 inline h-3.5 w-3.5 align-[-2px]" aria-hidden />
          {formatEventTime(event.start, city.timezone, il)} · {event.venueName}
        </p>
        <p className="mt-1 text-sm text-white/85">
          {min === 0 ? (
            <span className="font-bold text-apricot">{t.common.free}</span>
          ) : (
            <>
              {t.common.from} <span className="tabular font-bold text-apricot">{formatMoney({ amount: allIn, currency: event.currency }, il)}</span> {t.common.inclFees}
            </>
          )}
        </p>
      </div>
    </article>
  );
}

/** Photo tile with the title set over a dark gradient (gallery style). Children = the image/plate. */
export function TileLink({ href, title, sub, children, className, tag }: { href: string; title: string; sub?: string; children?: React.ReactNode; className?: string; tag?: string }) {
  return (
    <Link href={href} className={"group relative block overflow-hidden rounded-[var(--radius-lg)] bg-navy text-white " + (className ?? "")}>
      <div className="transition-transform duration-700 ease-[var(--ease-out-soft)] group-hover:scale-[1.04] [&>*]:!rounded-none">{children}</div>
      <div className="photo-fade absolute inset-0" aria-hidden />
      {tag && <span className="absolute start-5 top-5 rounded-lg border-2 border-white px-2 py-0.5 text-[0.72rem] font-semibold">{tag}</span>}
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 sm:p-6">
        <div>
          {sub && <p className="mb-1 line-clamp-2 text-sm text-white/85">{sub}</p>}
          <p className="text-lg font-semibold leading-tight">{title}</p>
        </div>
        <ArrowUpRight className="h-5 w-5 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100" aria-hidden />
      </div>
    </Link>
  );
}
