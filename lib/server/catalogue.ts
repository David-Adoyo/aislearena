import "server-only";
import { getCategory, groups } from "@/config/categories";
import { commercial } from "@/config/site";
import { getEventType } from "@/config/occasions";
import type { Motif } from "@/config/categories";
import type { Organiser, PublicEvent, Tone, Vendor } from "@/content/types";
import type { FeeModel } from "@/lib/fees";
import { policyDescriptions } from "@/modules/refunds/calculator";
import { asService, dbConfigured, many } from "./db";

/**
 * Public catalogue from the database (Stage 3/7 read side). Live listings and on-sale
 * events are mapped into the same shapes as the sample content, so every public page,
 * sitemap and structured-data builder works unchanged. Failures fall back to sample
 * content only (logged), so a database outage never takes the public site down.
 */

export type Photo = { src: string; alt: string };
export type DbCatalogue = { vendors: Vendor[]; events: PublicEvent[]; organisers: Organiser[]; photos: Map<string, Photo[]> };

const tones: Tone[] = ["charcoal", "terracotta", "olive", "gold", "ink"];
const toneFor = (s: string) => tones[[...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % tones.length]!;
const motifForCategory = (cat: string): Motif => groups.find((g) => g.id === getCategory(cat)?.group)?.motif ?? "spark";
/** Badge rule: the platform has checked business documents (see AISLE_ARENA_PRODUCT_REQUIREMENTS.md, Trust). */
export const VERIFIED_LEVELS = new Set(["business", "professional", "track_record"]);
const isVenueCategory = (cat: string) => getCategory(cat)?.group === "venues";

type ListingRow = {
  org_slug: string; org_name: string; org_about: string; category: string; city: string; service_areas: string[]; title: string; summary: string; description: string;
  currency: string; from_price: number | null; price_unit: string | null; capacity: number | null; languages: string[] | null; response_time_hours: number | null;
  cancellation_policy: string | null; deposit_pct: number | null; is_demo: boolean; listing_id: string;
  level: string | null; rating_avg: string | null; rating_count: number;
};
type EventRow = {
  id: string; slug: string; title: string; type: string; city: string; venue_name: string; address: string; starts_at: Date; ends_at: Date; currency: string;
  fee_model: string; founding: boolean; org_slug: string; summary: string; description: string; refund_policy: string; status: string; is_demo: boolean;
};
type TypeRow = { id: string; event_id: string; name: string; description: string; price: number; capacity: number; sold: number; held: number; max_per_order: number; sales_start: Date | null; sales_end: Date | null };
type MediaRow = { id: string; listing_id: string | null; event_id: string | null; alt: string; gallery: string };

export async function loadDbCatalogue(includeDemo: boolean): Promise<DbCatalogue | null> {
  if (!dbConfigured) return null;
  try {
    return await asService(async (c) => {
      const [listings, packages, events, types, organisers, media] = await Promise.all([
        many<ListingRow>(c, `select distinct on (o.id) o.slug as org_slug, o.name as org_name, o.about as org_about, l.category, l.city, l.service_areas, l.title, l.summary, l.description,
              l.currency, l.from_price, l.price_unit, (l.attributes->>'capacity')::int as capacity, v.languages, v.response_time_hours, v.cancellation_policy, v.deposit_pct, l.is_demo, l.id as listing_id,
              v.verification_level::text as level, r.rating_avg::text, coalesce(r.rating_count, 0)::int as rating_count
            from public.listings l join public.organisations o on o.id = l.organisation_id and o.status = 'active'
            left join public.vendor_profiles v on v.organisation_id = o.id
            left join lateral (select round(avg(rv.rating)::numeric, 1) as rating_avg, count(*) as rating_count from public.reviews rv
                                where rv.organisation_id = o.id and rv.status = 'published') r on true
           where l.status = 'live' and ($1 or not l.is_demo) order by o.id, l.created_at`, [includeDemo]),
        many<{ listing_id: string; name: string; price: number; unit: string | null; includes: string[] }>(c,
          "select p.listing_id, p.name, p.price, p.unit, p.includes from public.packages p join public.listings l on l.id = p.listing_id where l.status = 'live' order by p.position"),
        many<EventRow>(c, `select e.id, e.slug, e.title, e.type, e.city, e.venue_name, e.address, e.starts_at, e.ends_at, e.currency, e.fee_model::text, o.slug as org_slug, e.summary, e.description,
              e.refund_policy, e.status::text, e.is_demo,
              (o.founding_member and o.created_at > now() - make_interval(months => $2::int)) as founding
            from public.public_events e join public.organisations o on o.id = e.organisation_id
           where e.status in ('published', 'postponed', 'cancelled', 'ended') and ($1 or not e.is_demo)`, [includeDemo, commercial.foundingPeriodMonths]),
        many<TypeRow>(c, `select t.id, t.event_id, t.name, t.description, t.price, t.capacity, t.sold, t.held, t.max_per_order, t.sales_start, t.sales_end from public.ticket_types t
            join public.public_events e on e.id = t.event_id where e.status in ('published', 'postponed', 'cancelled', 'ended') and t.visibility = 'public' order by t.position, t.price`),
        many<{ slug: string; name: string; city: string; about: string; is_demo: boolean }>(c, `select o.slug, o.name, coalesce(o.city, '') as city, o.about, o.is_demo from public.organisations o
            where o.status = 'active' and exists (select 1 from public.public_events e where e.organisation_id = o.id and e.status in ('published', 'postponed', 'ended')) and ($1 or not o.is_demo)`, [includeDemo]),
        many<MediaRow>(c, `select m.id, m.listing_id, m.event_id, m.alt, m.gallery from public.media_assets m
            left join public.listings l on l.id = m.listing_id left join public.public_events e on e.id = m.event_id
           where m.gallery in ('promo', 'recap') and (l.status = 'live' or e.status in ('published', 'postponed', 'ended')) order by m.position, m.created_at`),
      ]);
      const photos = new Map<string, Photo[]>();
      for (const m of media) {
        const key = m.listing_id ? `listing:${m.listing_id}` : m.gallery === "recap" ? `recap:${m.event_id}` : `event:${m.event_id}`;
        photos.set(key, [...(photos.get(key) ?? []), { src: `/media/${m.id}`, alt: m.alt }]);
      }
      const vendors: Vendor[] = listings.map((l) => {
        const policy = (l.cancellation_policy ?? "moderate") as keyof typeof policyDescriptions;
        const vendorPhotos = photos.get(`listing:${l.listing_id}`);
        if (vendorPhotos) photos.set(`vendor:${l.org_slug}`, vendorPhotos);
        return {
          slug: l.org_slug, name: l.org_name, category: l.category, city: l.city, serviceAreas: l.service_areas, tagline: l.summary || l.title,
          about: l.description || l.org_about, currency: l.currency, fromPrice: l.from_price ?? undefined, priceUnit: l.price_unit ?? undefined,
          responseTime: l.response_time_hours ? `Usually within ${l.response_time_hours} hours` : undefined, languages: l.languages ?? ["en"],
          packages: packages.filter((p) => p.listing_id === l.listing_id).map((p) => ({ name: p.name, price: p.price, unit: p.unit ?? undefined, includes: p.includes })),
          policies: { cancellation: policyDescriptions[policy] ?? "Set out in each quotation.", deposit: `${l.deposit_pct ?? 30}% deposit to confirm; the balance follows the schedule in your quotation.` },
          faqs: [], motif: motifForCategory(l.category), tone: toneFor(l.org_slug),
          venue: isVenueCategory(l.category) && l.capacity ? { seated: l.capacity, standing: l.capacity, setting: "both", catering: "Ask the venue" } : undefined,
          cover: vendorPhotos?.[0], isDemo: l.is_demo,
          rating: l.rating_count > 0 && l.rating_avg ? { avg: Number(l.rating_avg), count: l.rating_count } : undefined,
          verified: VERIFIED_LEVELS.has(l.level ?? ""),
        } satisfies Vendor;
      });
      const mappedEvents: PublicEvent[] = events.map((e) => {
        const evPhotos = photos.get(`event:${e.id}`);
        if (evPhotos) photos.set(`event-slug:${e.slug}`, evPhotos);
        const recap = photos.get(`recap:${e.id}`);
        if (recap) photos.set(`recap-slug:${e.slug}`, recap);
        return {
          slug: e.slug, title: e.title, type: e.type, city: e.city, venueName: e.venue_name, address: e.address, start: e.starts_at.toISOString(), end: e.ends_at.toISOString(),
          currency: e.currency, feeModel: e.fee_model as FeeModel, feePct: e.founding ? commercial.foundingTicketFeePct : commercial.ticketFeePct, organiser: e.org_slug, summary: e.summary, description: e.description.split(/\n{2,}/).filter(Boolean),
          programme: [], refundPolicy: e.refund_policy || "Refunds follow the organiser's policy shown at checkout.",
          ticketTypes: types.filter((t) => t.event_id === e.id).map((t) => ({ id: t.id, name: t.name, description: t.description || undefined, price: t.price, capacity: t.capacity, sold: t.sold + t.held, maxPerOrder: t.max_per_order, salesStart: t.sales_start?.toISOString(), salesEnd: t.sales_end?.toISOString() })),
          status: e.status === "postponed" ? "postponed" : e.status === "cancelled" ? "cancelled" : "scheduled",
          motif: getEventType(e.type)?.motif ?? "spark", tone: toneFor(e.slug), cover: evPhotos?.[0], isDemo: e.is_demo,
        } satisfies PublicEvent;
      });
      return {
        vendors, events: mappedEvents, photos,
        organisers: organisers.map((o) => ({ slug: o.slug, name: o.name, city: o.city, about: o.about, motif: "note" as Motif, tone: toneFor(o.slug), isDemo: o.is_demo })),
      };
    });
  } catch (e) {
    console.error("[catalogue] database read failed; serving sample content only", (e as Error).message);
    return null;
  }
}

export type PublicReview = { id: string; rating: number; title: string; body: string; author: string; created_at: Date; reply: string | null; kind: "booking" | "ticket" };

/** Latest published reviews for a business. Every review is tied to a completed booking or a ticket order. */
export async function loadVendorReviews(orgSlug: string, limit = 12): Promise<PublicReview[]> {
  if (!dbConfigured) return [];
  try {
    return await asService((c) => many<PublicReview>(c, `select r.id, r.rating, r.title, r.body, r.created_at, rr.body as reply,
        case when r.booking_id is not null then 'booking' else 'ticket' end as kind,
        coalesce(nullif(split_part(trim(p.display_name), ' ', 1), ''), 'A customer') as author
      from public.reviews r join public.organisations o on o.id = r.organisation_id
      left join public.review_replies rr on rr.review_id = r.id left join public.profiles p on p.id = r.author_id
     where o.slug = $1 and r.status = 'published' order by r.created_at desc limit $2`, [orgSlug, limit]));
  } catch (e) {
    console.error("[catalogue] reviews read failed", (e as Error).message);
    return [];
  }
}
