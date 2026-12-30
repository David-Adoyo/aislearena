import { cleanQrText } from "@/lib/qr-brand";
import "server-only";
import { brandCols, ticketBrandingReady, qrTextReady } from "./ticket-branding";
import { asService, asUser, dbErrorMessage, many, one } from "./db";
import { orderCommission } from "@/lib/ticket-costing";
import { ticketFeeBps } from "./ticketing";

type Result<T = undefined> = { ok: true; data: T } | { ok: false; message: string };
async function attempt<T>(fn: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    return { ok: false, message: dbErrorMessage(e) };
  }
}

export type OrgContext = { id: string; slug: string; name: string; role: string; capabilities: string[]; currency: string; country_code: string; city: string | null; is_demo: boolean; verification: string | null; founding_member: boolean };

/** Resolve an organisation the viewer belongs to (portal guard). */
export async function orgForMember(uid: string, slug: string): Promise<OrgContext | null> {
  return asService((c) => one<OrgContext>(c, `select o.id, o.slug, o.name, m.role::text as role, o.currency, o.country_code, o.city, o.is_demo, o.founding_member,
      coalesce(v.verification_level::text, op.verification_level::text) as verification,
      coalesce((select array_agg(capability::text) from public.organisation_capabilities where organisation_id = o.id), '{}') as capabilities
      from public.organisations o join public.memberships m on m.organisation_id = o.id and m.user_id = $2
      left join public.vendor_profiles v on v.organisation_id = o.id left join public.organiser_profiles op on op.organisation_id = o.id where o.slug = $1`, [slug, uid]).then((r) => r ?? null));
}

export function createOrganisation(uid: string, p: { slug: string; name: string; capability: "vendor" | "organiser"; country: string; city: string; currency: string; category?: string }) {
  return attempt(() => asUser(uid, async (c) => (await one<{ id: string }>(c, "select public.create_organisation($1, $2, $3::public.capability[], $4, $5, $6, $7) as id",
    [p.slug, p.name, [p.capability], p.country, p.city, p.currency, p.category ?? null]))!.id));
}

export function submitVerification(uid: string, orgId: string, level: "identity" | "business" | "professional", notes: string) {
  return attempt(() => asUser(uid, (c) => c.query("insert into public.verification_cases (organisation_id, level, submitted_by, notes) values ($1, $2, $3, $4)", [orgId, level, uid, notes]).then(() => undefined)));
}

export const verificationCases = (uid: string, orgId: string) =>
  asUser(uid, (c) => many<{ id: string; level: string; status: string; created_at: Date; decision_reason: string | null }>(c, "select id, level::text, status::text, created_at, decision_reason from public.verification_cases where organisation_id = $1 order by created_at desc", [orgId]));

// Vendor listings -----------------------------------------------------------
export type ListingRow = { id: string; slug: string; title: string; category: string; city: string; status: string; from_price: number | null; currency: string; summary: string; description: string; service_areas: string[]; capacity: number | null; is_demo: boolean };

export const orgListings = (uid: string, orgId: string) =>
  asUser(uid, (c) => many<ListingRow>(c, "select id, slug, title, category, city, status, from_price, currency, summary, description, service_areas, (attributes->>'capacity')::int as capacity, is_demo from public.listings where organisation_id = $1 order by created_at", [orgId]));

export function saveListing(uid: string, orgId: string, p: { id?: string; slug: string; title: string; category: string; city: string; serviceAreas: string[]; currency: string; fromPrice: number | null; summary: string; description: string; status: "draft" | "live" | "paused"; capacity?: number | null }) {
  return attempt(() => asUser(uid, async (c) => {
    const attrs = JSON.stringify(p.capacity ? { capacity: p.capacity } : {});
    if (p.id) {
      await c.query(`update public.listings set title = $3, category = $4, city = $5, service_areas = $6, currency = $7, from_price = $8, summary = $9, description = $10, status = $11, attributes = $12
        where id = $1 and organisation_id = $2`, [p.id, orgId, p.title, p.category, p.city, p.serviceAreas, p.currency, p.fromPrice, p.summary, p.description, p.status, attrs]);
      return p.id;
    }
    return (await one<{ id: string }>(c, `insert into public.listings (organisation_id, slug, title, category, city, service_areas, currency, from_price, summary, description, status, attributes)
      values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) returning id`, [orgId, p.slug, p.title, p.category, p.city, p.serviceAreas, p.currency, p.fromPrice, p.summary, p.description, p.status, attrs]))!.id;
  }));
}

/** Live listings from the database (search service, Stage 3). Demo rows only outside production. */
export async function searchListings(p: { category?: string; city?: string; q?: string; includeDemo: boolean }) {
  return asUser(null, (c) => many<ListingRow & { org_name: string; org_slug: string; verification: string | null }>(c,
    `select l.id, l.slug, l.title, l.category, l.city, l.status, l.from_price, l.currency, l.summary, l.description, l.service_areas, (l.attributes->>'capacity')::int as capacity, l.is_demo,
            o.name as org_name, o.slug as org_slug, v.verification_level::text as verification
       from public.listings l join public.organisations o on o.id = l.organisation_id left join public.vendor_profiles v on v.organisation_id = o.id
      where l.status = 'live' and ($1::text is null or l.category = $1) and ($2::text is null or l.city = $2 or $2 = any (l.service_areas))
        and ($3::text is null or (l.title || ' ' || l.summary) ilike '%' || $3 || '%') and ($4 or not l.is_demo)
      order by l.is_demo, l.created_at desc limit 60`, [p.category ?? null, p.city ?? null, p.q?.trim() || null, p.includeDemo]));
}

export const orgIdBySlug = (slug: string) => asService((c) => one<{ id: string; name: string; currency: string }>(c, "select id, name, currency from public.organisations where slug = $1", [slug]));

// Organiser events ------------------------------------------------------------
export const orgEvents = (uid: string, orgId: string) =>
  asUser(uid, (c) => many<{ id: string; slug: string; title: string; status: string; starts_at: Date; ends_at: Date; capacity: number; sold: number; held: number; currency: string; is_demo: boolean }>(c,
    "select id, slug, title, status::text, starts_at, ends_at, capacity, sold, held, currency, is_demo from public.public_events where organisation_id = $1 order by starts_at", [orgId]));

export function createEvent(uid: string, orgId: string, p: { slug: string; title: string; type: string; summary: string; description: string; city: string; country: string; venue: string; address: string; timezone: string; startsAt: string; endsAt: string; currency: string; feeModel: string; capacity: number; refundPolicy: string }) {
  return attempt(() => asUser(uid, async (c) => (await one<{ id: string }>(c, `insert into public.public_events (organisation_id, slug, title, type, summary, description, city, country_code, venue_name, address, timezone, starts_at, ends_at, currency, fee_model, capacity, refund_policy)
    values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17) returning id`,
    [orgId, p.slug, p.title, p.type, p.summary, p.description, p.city, p.country, p.venue, p.address, p.timezone, p.startsAt, p.endsAt, p.currency, p.feeModel, p.capacity, p.refundPolicy]))!.id));
}

export async function eventForOrganiser(uid: string, eventId: string) {
  if (!/^[0-9a-f-]{36}$/.test(eventId)) return null;
  return asUser(uid, async (c) => {
    const e = await one<{ id: string; slug: string; title: string; status: string; starts_at: Date; ends_at: Date; capacity: number; sold: number; held: number; currency: string; fee_model: string; organisation_id: string; is_demo: boolean; sales_paused: boolean; review_note: string | null; allow_reentry: boolean; venue_name: string; city: string; timezone: string;
      ticket_bg: string | null; ticket_accent: string | null; ticket_message: string; ticket_show_cover: boolean; ticket_qr_text: string; ticket_logo: string | null; cover: string | null; org_name: string }>(c,
      `select id, slug, title, status::text, starts_at, ends_at, capacity, sold, held, currency, fee_model::text, organisation_id, is_demo, sales_paused, review_note, allow_reentry, venue_name, city, timezone,
         ${await brandCols(c)},
         (select m.id::text from public.media_assets m where m.event_id = e.id and m.gallery = 'ticket_logo' and m.storage_path <> 'pending' limit 1) as ticket_logo,
         (select m.id::text from public.media_assets m where m.event_id = e.id and m.gallery = 'promo' and m.storage_path <> 'pending' order by m.position, m.created_at limit 1) as cover,
         (select o.name from public.organisations o where o.id = e.organisation_id) as org_name
       from public.public_events e where id = $1 and public.is_org_member(organisation_id)`, [eventId]);
    if (!e) return null;
    const [types, gates, staff, promos, announcements, orders, devices] = await Promise.all([
      many<{ id: string; name: string; price: number; capacity: number; sold: number; held: number; max_per_order: number; visibility: string; admissions_per_ticket: number; seats: number; sales_start: Date | null; sales_end: Date | null }>(c, "select id, name, price, capacity, sold, held, max_per_order, visibility, admissions_per_ticket, sales_start, sales_end, (select count(*)::int from public.seats s where s.ticket_type_id = tt.id) as seats from public.ticket_types tt where event_id = $1 order by position, price", [eventId]),
      many<{ id: string; name: string }>(c, "select id, name from public.gates where event_id = $1 order by name", [eventId]),
      many<{ user_id: string; email: string; gate: string | null }>(c, "select s.user_id, p.email, g.name as gate from public.gate_staff s join public.profiles p on p.id = s.user_id left join public.gates g on g.id = s.gate_id where s.event_id = $1", [eventId]).catch(() => []),
      many<{ id: string; code: string; kind: string; value: number; used: number; max_uses: number | null }>(c, "select id, code, kind, value, used, max_uses from public.promo_codes where event_id = $1", [eventId]),
      many<{ id: string; title: string; body: string; recipients: number; created_at: Date }>(c, "select id, title, body, recipients, created_at from public.event_announcements where event_id = $1 order by created_at desc", [eventId]),
      many<{ id: string; reference: string; buyer_name: string; buyer_email: string; total: number; status: string; created_at: Date; source: string; tickets: number }>(c,
        "select o.id, o.reference, o.buyer_name, o.buyer_email, o.total, o.status::text, o.created_at, o.source, (select count(*)::int from public.tickets t where t.order_id = o.id) as tickets from public.ticket_orders o where o.event_id = $1 and o.status in ('fulfilled', 'paid', 'refunded', 'partially_refunded') order by o.created_at desc limit 200", [eventId]),
      many<{ id: string; label: string; pairing_code: string; paired_at: Date | null }>(c, "select id, label, pairing_code, paired_at from public.scanner_devices where event_id = $1 and revoked_at is null", [eventId]),
    ]);
    const sales = await one<{ gross: number; fees: number; orders: number }>(c, "select coalesce(sum(total), 0)::bigint as gross, coalesce(sum(fee_total), 0)::bigint as fees, count(*)::int as orders from public.ticket_orders where event_id = $1 and status = 'fulfilled' and source = 'sale'", [eventId]);
    return { event: e, types, gates, staff, promos, announcements, orders, devices, sales: sales!, brandingReady: await ticketBrandingReady(c), qrTextReady: await qrTextReady(c) };
  });
}

export function addTicketType(uid: string, eventId: string, p: { name: string; description: string; price: number; currency: string; capacity: number; maxPerOrder: number; admissions: number; visibility: string; salesStart?: Date | null; salesEnd?: Date | null }) {
  return attempt(() => asUser(uid, (c) => c.query(`insert into public.ticket_types (event_id, name, description, price, currency, capacity, max_per_order, admissions_per_ticket, visibility, sales_start, sales_end, position)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, (select count(*) from public.ticket_types where event_id = $1))`, [eventId, p.name, p.description, p.price, p.currency, p.capacity, p.maxPerOrder, p.admissions, p.visibility, p.salesStart ?? null, p.salesEnd ?? null]).then(() => undefined)));
}

/** Change when a ticket type goes on and off sale. Row-level security limits this to the event's team. */
export function setTicketSalesWindow(uid: string, typeId: string, eventId: string, start: Date | null, end: Date | null) {
  return attempt(() => asUser(uid, async (c) => {
    const r = await c.query("update public.ticket_types set sales_start = $3, sales_end = $4 where id = $1 and event_id = $2", [typeId, eventId, start, end]);
    if (!r.rowCount) throw new Error("Ticket type not found.");
  }));
}

/** Complimentary tickets: free, no fees, issued straight to a guest. */
export function issueComplimentary(uid: string, typeId: string, p: { name: string; email: string; quantity: number }) {
  return attempt(() => asUser(uid, async (c) => (await one<{ id: string }>(c, "select public.issue_complimentary_tickets($1, $2, $3, $4) as id", [typeId, p.name, p.email, p.quantity]))!.id));
}

export function addSeatBlock(uid: string, typeId: string, b: { section: string; rows: number; perRow: number; accessibleRows: string[] }) {
  return attempt(() => asUser(uid, async (c) => (await one<{ n: number }>(c, "select public.create_seat_block($1, $2, $3, $4, $5::text[]) as n", [typeId, b.section, b.rows, b.perRow, b.accessibleRows]))!.n));
}

export function addGate(uid: string, eventId: string, name: string) {
  return attempt(() => asUser(uid, (c) => c.query("insert into public.gates (event_id, name) values ($1, $2)", [eventId, name]).then(() => undefined)));
}

export function addPromo(uid: string, eventId: string, p: { code: string; kind: "percent" | "fixed"; value: number; maxUses: number | null }) {
  return attempt(() => asUser(uid, (c) => c.query("insert into public.promo_codes (event_id, code, kind, value, max_uses) values ($1, $2, $3, $4, $5)", [eventId, p.code, p.kind, p.value, p.maxUses]).then(() => undefined)));
}

/** Gate staff are invited by email; the account must exist (they sign in once first). */
export function addGateStaff(uid: string, eventId: string, email: string, gateId: string | null) {
  return attempt(async () => {
    const user = await asService((c) => one<{ id: string }>(c, "select id from auth.users where email = $1", [email]));
    if (!user) throw new Error("Ask them to sign in once with this email, then add them again.");
    await asUser(uid, (c) => c.query("insert into public.gate_staff (event_id, user_id, gate_id) values ($1, $2, $3) on conflict (event_id, user_id) do update set gate_id = excluded.gate_id", [eventId, user.id, gateId]));
  });
}

export function addDevice(uid: string, eventId: string, label: string) {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  return attempt(() => asUser(uid, (c) => c.query("insert into public.scanner_devices (event_id, label, pairing_code) values ($1, $2, $3)", [eventId, label, code]).then(() => code)));
}

export function setEventStatus(uid: string, eventId: string, action: "submit" | "pause" | "resume" | "postpone") {
  return attempt(() => asUser(uid, async (c) => {
    const sql = {
      submit: "update public.public_events set status = 'in_review' where id = $1 and status = 'draft' and exists (select 1 from public.ticket_types where event_id = $1)",
      pause: "update public.public_events set sales_paused = true where id = $1 and status = 'published'",
      resume: "update public.public_events set sales_paused = false where id = $1 and status = 'published'",
      postpone: "update public.public_events set status = 'postponed' where id = $1 and status = 'published'",
    }[action];
    const r = await c.query(sql, [eventId]);
    if (r.rowCount === 0) throw new Error(action === "submit" ? "Add at least one ticket type before submitting for review." : "This action is not available for the event's current status.");
  }));
}

export function announce(uid: string, eventId: string, title: string, body: string) {
  return attempt(async () => {
    const n = await asService((c) => one<{ n: number }>(c, "select count(distinct holder_id)::int as n from public.tickets where event_id = $1 and status in ('valid', 'checked_in')", [eventId]));
    await asUser(uid, (c) => c.query("insert into public.event_announcements (event_id, title, body, sent_by, recipients) values ($1, $2, $3, $4, $5)", [eventId, title, body, uid, n!.n]));
    return n!.n;
  });
}

export const gateStaffEvents = (uid: string) =>
  asUser(uid, (c) => many<{ id: string; title: string; starts_at: Date; venue_name: string; is_demo: boolean }>(c,
    `select e.id, e.title, e.starts_at, e.venue_name, e.is_demo from public.public_events e where public.is_gate_staff(e.id) and e.status in ('published', 'postponed') and e.ends_at > now() - interval '1 day' order by e.starts_at`));

export const eventGates = (uid: string, eventId: string) => asUser(uid, (c) => many<{ id: string; name: string }>(c, "select id, name from public.gates where event_id = $1 order by name", [eventId]));

export async function orgReviews(orgId: string) {
  return asService((c) => many<{ id: string; rating: number; title: string; body: string; created_at: Date; reply: string | null; status: string }>(c,
    "select r.id, r.rating, r.title, r.body, r.created_at, rr.body as reply, r.status from public.reviews r left join public.review_replies rr on rr.review_id = r.id where r.organisation_id = $1 order by r.created_at desc", [orgId]));
}

export function replyToReview(uid: string, reviewId: string, body: string) {
  return attempt(() => asUser(uid, (c) => c.query("insert into public.review_replies (review_id, author_id, body) values ($1, $2, $3)", [reviewId, uid, body]).then(() => undefined)));
}

// Photos (listings and events) -------------------------------------------------
export type PhotoRow = { id: string; alt: string; position: number; width: number | null; height: number | null };
const MAX_PHOTOS = 12;
/** Post-event (recap) gallery size per event. */
export const MAX_RECAP_PHOTOS = 60;
export type Gallery = "promo" | "recap" | "ticket_logo";

/** Upload a photo for a listing or an event the viewer manages (owner, admin or staff). */
export async function addPhoto(uid: string, orgId: string, target: { listingId?: string; eventId?: string }, file: File, alt: string, gallery: Gallery = "promo") {
  const { prepareImage, putImage, newMediaId } = await import("./storage");
  try {
    const img = await prepareImage(file);
    return await attempt(() => asService(async (c) => {
      const member = await one<{ ok: boolean }>(c, "select exists (select 1 from public.memberships where organisation_id = $1 and user_id = $2 and role in ('owner', 'admin', 'staff')) as ok", [orgId, uid]);
      if (!member?.ok) throw new Error("not authorised");
      if (gallery !== "promo" && !target.eventId) throw new Error("not found");
      if (gallery === "ticket_logo" && !(await ticketBrandingReady(c))) throw new Error("Ticket design is being switched on for your account. Please try again shortly.");
      const owned = target.listingId
        ? await one<{ ok: boolean; started: boolean; status: string }>(c, "select true as ok, true as started, 'live' as status from public.listings where id = $1 and organisation_id = $2", [target.listingId, orgId])
        : await one<{ ok: boolean; started: boolean; status: string }>(c, "select true as ok, starts_at <= now() as started, status::text as status from public.public_events where id = $1 and organisation_id = $2", [target.eventId, orgId]);
      if (!owned?.ok) throw new Error("not found");
      if (gallery === "recap" && (!owned.started || ["draft", "in_review", "cancelled"].includes(owned.status))) throw new Error("Post-event photos can be added once the event has started.");
      // A ticket logo replaces the previous one (one per event).
      const replaced = gallery === "ticket_logo"
        ? await many<{ storage_path: string }>(c, "delete from public.media_assets where event_id = $1 and gallery = 'ticket_logo' returning storage_path", [target.eventId])
        : [];
      const n = await one<{ n: number }>(c, "select count(*)::int as n from public.media_assets where (listing_id = $1 or event_id = $2) and gallery = $3", [target.listingId ?? null, target.eventId ?? null, gallery]);
      const max = gallery === "recap" ? MAX_RECAP_PHOTOS : MAX_PHOTOS;
      if ((n?.n ?? 0) >= max) throw new Error(`You can add up to ${max} photos.`);
      const id = newMediaId();
      // Insert the row first (FK target for the blob), then the bytes, in one transaction.
      await c.query(`insert into public.media_assets (id, organisation_id, listing_id, event_id, storage_path, alt, position, content_type, byte_size, width, height, uploaded_by, gallery)
        values ($1, $2, $3, $4, 'pending', $5, $6, $7, $8, $9, $10, $11, $12)`,
        [id, orgId, target.listingId ?? null, target.eventId ?? null, alt.slice(0, 200), n?.n ?? 0, img.type, img.data.length, img.width, img.height, uid, gallery]);
      const path = await putImage(c, id, img.data, img.type);
      await c.query("update public.media_assets set storage_path = $2 where id = $1", [id, path]);
      if (replaced.length) {
        const { removeImage } = await import("./storage");
        await Promise.all(replaced.filter((r) => r.storage_path !== "pending").map((r) => removeImage(r.storage_path).catch(() => undefined)));
      }
      return id;
    }));
  } catch (e) {
    return { ok: false as const, message: (e as Error).message };
  }
}

export async function removePhoto(uid: string, orgId: string, mediaId: string) {
  const { removeImage } = await import("./storage");
  return attempt(() => asUser(uid, async (c) => {
    const row = await one<{ storage_path: string }>(c, "delete from public.media_assets where id = $1 and organisation_id = $2 returning storage_path", [mediaId, orgId]);
    if (!row) throw new Error("Photo not found.");
    await removeImage(row.storage_path);
  }));
}

export async function makeCoverPhoto(uid: string, orgId: string, mediaId: string) {
  return attempt(() => asUser(uid, async (c) => {
    const row = await one<{ listing_id: string | null; event_id: string | null; gallery: string }>(c, "select listing_id, event_id, gallery from public.media_assets where id = $1 and organisation_id = $2", [mediaId, orgId]);
    if (!row) throw new Error("Photo not found.");
    await c.query("update public.media_assets set position = position + 1 where (listing_id = $1 or event_id = $2) and gallery = $4 and id <> $3", [row.listing_id, row.event_id, mediaId, row.gallery]);
    await c.query("update public.media_assets set position = 0 where id = $1", [mediaId]);
  }));
}

/** Save an event's ticket design. Members who can edit the event (owner, admin, staff) may change it. */
export function saveTicketDesign(uid: string, eventId: string, d: { bg: string | null; accent: string | null; message: string; showCover: boolean; qrText: string }) {
  return attempt(() => asUser(uid, async (c) => {
    if (!(await ticketBrandingReady(c))) throw new Error("Ticket design is being switched on for your account. Please try again shortly.");
    const r = await c.query("update public.public_events set ticket_bg = $2, ticket_accent = $3, ticket_message = $4, ticket_show_cover = $5 where id = $1", [eventId, d.bg, d.accent, d.message, d.showCover]);
    if (r.rowCount && (await qrTextReady(c))) await c.query("update public.public_events set ticket_qr_text = $2 where id = $1", [eventId, cleanQrText(d.qrText)]);
    if (!r.rowCount) throw new Error("Only the event's owners, admins and staff can change the ticket design.");
  }));
}

export const photosFor = (uid: string, target: { listingId?: string; eventId?: string }, gallery: Gallery = "promo") =>
  asUser(uid, (c) => many<PhotoRow>(c, "select id, alt, position, width, height from public.media_assets where (listing_id = $1 or event_id = $2) and gallery = $3 order by position, created_at",
    [target.listingId ?? null, target.eventId ?? null, gallery]));

export function saveVendorProfile(uid: string, orgId: string, p: { about: string; policy: string; deposit: number; responseHours: number | null; languages: string[] }) {
  return attempt(() => asUser(uid, async (c) => {
    const a = await c.query("update public.organisations set about = $2 where id = $1", [orgId, p.about]);
    if (!a.rowCount) throw new Error("Only owners and admins can edit the profile.");
    await c.query("update public.vendor_profiles set cancellation_policy = $2, deposit_pct = $3, response_time_hours = $4, languages = $5 where organisation_id = $1",
      [orgId, p.policy, p.deposit, p.responseHours, p.languages]);
  }));
}

export const vendorSetupState = (uid: string, orgId: string) =>
  asUser(uid, (c) => one<{ about: string; policy: string; deposit_pct: number; response_time_hours: number | null; languages: string[]; listings: number; live: number; photos: number; payout: boolean; verification_cases: number; first_listing: string | null }>(c,
    `select o.about, v.cancellation_policy as policy, v.deposit_pct, v.response_time_hours, v.languages,
       (select count(*)::int from public.listings l where l.organisation_id = o.id) as listings,
       (select count(*)::int from public.listings l where l.organisation_id = o.id and l.status = 'live') as live,
       (select count(*)::int from public.media_assets m where m.organisation_id = o.id and m.listing_id is not null) as photos,
       exists (select 1 from public.payout_accounts p where p.organisation_id = o.id) as payout,
       (select count(*)::int from public.verification_cases x where x.organisation_id = o.id) as verification_cases,
       (select l.id::text from public.listings l where l.organisation_id = o.id order by l.created_at limit 1) as first_listing
     from public.organisations o join public.vendor_profiles v on v.organisation_id = o.id where o.id = $1`, [orgId]));

/** Switch on ticket sales for a business (owner/admin; checked in the database). */
export function enableTicketSales(uid: string, orgId: string) {
  return attempt(() => asUser(uid, async (c) => { await c.query("select public.enable_ticket_sales($1)", [orgId]); }));
}

export type EventSales = { id: string; slug: string; title: string; status: string; starts_at: Date; capacity: number; sold: number; currency: string; fee_model: string; is_demo: boolean;
  orders: number; buyersPaid: number; commission: number; sellerGets: number };

/** Per-event ticket sales for an organisation: what buyers paid, platform commission and the seller's share. */
export async function ticketSalesByEvent(uid: string, orgId: string): Promise<EventSales[]> {
  return asUser(uid, async (c) => {
    const events = await many<Omit<EventSales, "orders" | "buyersPaid" | "commission" | "sellerGets">>(c,
      `select id, slug, title, status::text, starts_at, capacity, sold, currency, fee_model::text, is_demo from public.public_events
        where organisation_id = $1 and public.is_org_member(organisation_id) order by starts_at desc`, [orgId]);
    if (!events.length) return [];
    const orders = await many<{ event_id: string; face_total: number; fee_total: number; discount_total: number; total: number; model: string | null; fee_bps: number | null }>(c,
      `select event_id, face_total::float8 as face_total, fee_total::float8 as fee_total, discount_total::float8 as discount_total, total::float8 as total,
              fee_rule->>'model' as model, (fee_rule->>'fee_bps')::int as fee_bps
         from public.ticket_orders where event_id = any($1::uuid[]) and status in ('fulfilled', 'partially_refunded') and source = 'sale'`, [events.map((e) => e.id)]);
    return events.map((e) => {
      const mine = orders.filter((o) => o.event_id === e.id);
      let commission = 0, sellerGets = 0, buyersPaid = 0;
      for (const o of mine) {
        const r = orderCommission({ face: o.face_total, fee: o.fee_total, discount: o.discount_total, model: o.model ?? e.fee_model, feeBps: o.fee_bps ?? 0 });
        commission += r.commission; sellerGets += r.sellerGets; buyersPaid += o.total;
      }
      return { ...e, orders: mine.length, buyersPaid, commission, sellerGets };
    });
  });
}

/** The ticket fee (basis points) and VAT on platform fees that apply to an organisation now. */
export async function ticketPricingFor(orgId: string, currency: string, country: string) {
  return asService(async (c) => {
    const feeBps = await ticketFeeBps(c, orgId, "", currency);
    const vat = await one<{ rate_bps: number }>(c, `select rate_bps from public.tax_rules where active and country_code = $1 and kind = 'vat' and applies_to = 'platform_fees'
      and effective_from <= current_date and (effective_to is null or effective_to > current_date) limit 1`, [country]);
    return { feeBps, vatBps: vat?.rate_bps ?? 0 };
  });
}

export const eventSlug = (orgId: string, eventId: string) =>
  asService((c) => one<{ slug: string }>(c, "select slug from public.public_events where id = $1 and organisation_id = $2", [eventId, orgId])).then((r) => r?.slug ?? null);
