"use server";
import { DEFAULT_TICKET_ACCENT, DEFAULT_TICKET_BG, MAX_TICKET_MESSAGE, normaliseHex } from "@/lib/ticket-theme";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { invalidateCatalogue } from "@/lib/data";
import { currencyExponent } from "@/lib/money";
import * as B from "@/lib/server/bookings";
import * as O from "@/lib/server/organisations";
import * as F from "@/lib/server/finance";
import * as A from "@/lib/server/availability";
import { daysBetween } from "@/lib/calendar";
import { back, minor, num, str } from "@/lib/server/flash";
import { requireViewer } from "@/lib/server/session";
import type { PolicyName } from "@/modules/refunds/calculator";
import { reservedSlugs } from "@/config/reserved-slugs";

const uuid = (s: string) => (/^[0-9a-f-]{36}$/.test(s) ? s : "00000000-0000-0000-0000-000000000000");
const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);

/** Optional return path back into the setup wizard (validated: never an open redirect). */
function dest(form: FormData, fallback: string) {
  const n = str(form, "next");
  return /^\/(business|organiser)\/[a-z0-9-]+\/setup(\?step=\d)?$/.test(n) ? n : fallback;
}

async function guard(form: FormData, capability: "vendor" | "organiser") {
  const slug = str(form, "org");
  const v = await requireViewer(`/${capability === "vendor" ? "business" : "organiser"}/${slug}`);
  const org = await O.orgForMember(v.id, slug);
  if (!org || !org.capabilities.includes(capability)) redirect("/account?error=" + encodeURIComponent("You don't have access to that organisation."));
  return { v, org, base: `/${capability === "vendor" ? "business" : "organiser"}/${org.slug}` };
}

export async function createOrgAction(form: FormData) {
  const capability = str(form, "capability") === "organiser" ? "organiser" : "vendor";
  const from = capability === "vendor" ? "/business" : "/organiser";
  const v = await requireViewer(from);
  const name = str(form, "name");
  const slug = slugify(str(form, "slug") || name);
  if (name.length < 2) back(from, "error", "Enter your business name.");
  if (slug.length < 3 || reservedSlugs.has(slug)) back(from, "error", "Choose a different web address — that one is reserved or too short.");
  const r = await O.createOrganisation(v.id, { slug, name, capability, country: str(form, "country") || "KE", city: str(form, "city") || "nairobi", currency: str(form, "currency") || "KES", category: str(form, "category") || undefined });
  if (!r.ok) back(from, "error", r.message.includes("unique") || r.message.includes("duplicate") ? "That web address is taken — try another." : r.message);
  if (capability === "vendor") redirect(`/business/${slug}/setup?ok=${encodeURIComponent("Welcome! Five short steps and you're ready for enquiries.")}`);
  redirect(`/organiser/${slug}?ok=${encodeURIComponent("Welcome! Next: create your first event and submit verification so buyers can trust you.")}`);
}

// Vendor ---------------------------------------------------------------------
export async function sendQuoteAction(form: FormData) {
  const { v, org, base } = await guard(form, "vendor");
  const enquiry = uuid(str(form, "enquiry"));
  const path = `${base}/enquiries/${enquiry}`;
  let items: { description: string; quantity: number; unit_price: number }[] = [];
  try { items = JSON.parse(str(form, "items") || "[]"); } catch { /* handled below */ }
  const exp = currencyExponent(org.currency);
  // QuoteLines posts unit_price in hundredths; rescale for zero/three-decimal currencies.
  items = items.filter((i) => i.description && i.quantity > 0 && Number.isFinite(i.unit_price) && i.unit_price >= 0).map((i) => ({ ...i, unit_price: Math.round((i.unit_price / 100) * 10 ** exp), quantity: Math.min(10000, Math.round(i.quantity)) }));
  if (!items.length) back(path, "error", "Add at least one line with a description and price.");
  const discount = minor(form, "discount", exp) ?? 0;
  const tax = minor(form, "tax", exp) ?? 0;
  const deposit = num(form, "deposit") ?? 30;
  if ([discount, tax].some((n) => Number.isNaN(n) || n < 0) || deposit < 0 || deposit > 100) back(path, "error", "Check discount, tax and deposit.");
  const validUntil = str(form, "valid_until");
  if (!validUntil || new Date(validUntil) < new Date(new Date().toDateString())) back(path, "error", "Choose a validity date in the future.");
  const policy = (["flexible", "moderate", "strict"].includes(str(form, "policy")) ? str(form, "policy") : "moderate") as PolicyName;
  const r = await B.sendQuotation(v.id, enquiry, { items, discount, tax, depositPct: deposit, validUntil, policy, terms: str(form, "terms").slice(0, 4000), notes: str(form, "notes").slice(0, 2000) });
  back(path, r.ok ? "ok" : "error", r.ok ? "Quotation sent. The customer has been notified." : r.message);
}

export async function declineEnquiryAction(form: FormData) {
  const { v, base } = await guard(form, "vendor");
  const id = uuid(str(form, "enquiry"));
  const r = await B.setEnquiryStatus(v.id, id, "closed_declined");
  back(`${base}/enquiries/${id}`, r.ok ? "ok" : "error", r.ok ? "Enquiry declined." : r.message);
}

export async function saveListingAction(form: FormData) {
  const { v, org, base } = await guard(form, "vendor");
  const path = `${base}/listings`;
  const title = str(form, "title");
  if (title.length < 3) back(path, "error", "Give the listing a title.");
  const fromPrice = minor(form, "from_price", currencyExponent(org.currency));
  if (fromPrice !== null && (Number.isNaN(fromPrice) || fromPrice < 0)) back(path, "error", "Starting price must be a number.");
  const id = str(form, "id");
  const r = await O.saveListing(v.id, org.id, {
    id: id ? uuid(id) : undefined, slug: slugify(str(form, "slug") || `${org.slug}-${title}`), title, category: str(form, "category"), city: str(form, "city"),
    serviceAreas: str(form, "areas").split(",").map((s) => slugify(s)).filter(Boolean).slice(0, 20), currency: org.currency, fromPrice,
    summary: str(form, "summary").slice(0, 300), description: str(form, "description").slice(0, 8000), status: (["draft", "live", "paused"].includes(str(form, "status")) ? str(form, "status") : "draft") as "draft" | "live" | "paused",
    capacity: num(form, "capacity"),
  });
  back(dest(form, path), r.ok ? "ok" : "error", r.ok ? "Listing saved." : r.message);
}

export async function replyReviewAction(form: FormData) {
  const { v, base } = await guard(form, "vendor");
  const body = str(form, "body");
  if (body.length < 2) back(`${base}/reviews`, "error", "Write a reply first.");
  const r = await O.replyToReview(v.id, uuid(str(form, "review")), body.slice(0, 2000));
  back(`${base}/reviews`, r.ok ? "ok" : "error", r.ok ? "Reply published." : r.message);
}

// Shared (vendor & organiser) ---------------------------------------------------
async function guardAny(form: FormData) {
  const cap = str(form, "portal") === "organiser" ? "organiser" : "vendor";
  return guard(form, cap);
}

export async function verificationAction(form: FormData) {
  const { v, org, base } = await guardAny(form);
  const level = (["identity", "business", "professional"].includes(str(form, "level")) ? str(form, "level") : "identity") as "identity" | "business" | "professional";
  const notes = str(form, "notes");
  if (notes.length < 10) back(dest(form, `${base}/settings`), "error", "Describe the documents you're providing (registration number, ID type, licences).");
  const r = await O.submitVerification(v.id, org.id, level, notes.slice(0, 2000));
  back(dest(form, `${base}/settings`), r.ok ? "ok" : "error", r.ok ? "Submitted. Our trust team reviews verifications within 2 working days." : r.message);
}

export async function payoutAccountAction(form: FormData) {
  const { v, org, base } = await guardAny(form);
  const method = str(form, "method") === "bank" ? "bank" : "mpesa";
  const name = str(form, "name"), number = str(form, "number").replace(/\s/g, "");
  if (name.length < 2 || number.length < 6) back(dest(form, `${base}/earnings`), "error", "Enter the account name and number.");
  const r = await F.setPayoutAccount(v.id, org.id, { method, name, number, bank: str(form, "bank") || undefined });
  back(dest(form, `${base}/earnings`), r.ok ? "ok" : "error", r.ok ? "Payout details saved. For your security, payouts to new details start after a 48-hour cool-off, and your team has been notified." : r.message);
}

export async function requestPayoutAction(form: FormData) {
  const { v, org, base } = await guardAny(form);
  const r = await F.requestPayout(v.id, org.id, org.currency);
  back(`${base}/earnings`, r.ok ? "ok" : "error", r.ok ? "Payout requested. Finance approves payouts on working days." : r.message);
}

export async function enableTicketSalesAction(form: FormData) {
  const { v, org, base } = await guard(form, "vendor");
  if (!["owner", "admin"].includes(org.role)) back(`${base}/tickets`, "error", "Only the business owner or an admin can turn on ticket sales.");
  const r = await O.enableTicketSales(v.id, org.id);
  back(`${base}/tickets`, r.ok ? "ok" : "error", r.ok ? "Ticket sales are on. Create your first event below." : r.message);
}

// Organiser ---------------------------------------------------------------------
export async function createEventAction(form: FormData) {
  const { v, org, base } = await guard(form, "organiser");
  const path = `${base}/events/new`;
  const title = str(form, "title");
  const starts = str(form, "starts_at"), ends = str(form, "ends_at"), tz = str(form, "timezone") || "Africa/Nairobi";
  if (title.length < 3) back(path, "error", "Give the event a title.");
  if (!starts || !ends) back(path, "error", "Set the start and end time.");
  const startsAt = zonedToUtc(starts, tz), endsAt = zonedToUtc(ends, tz);
  if (!(endsAt > startsAt)) back(path, "error", "The event must end after it starts.");
  if (startsAt < new Date()) back(path, "error", "The start time is in the past.");
  const capacity = num(form, "capacity");
  if (!capacity || capacity < 1) back(path, "error", "Set the venue capacity.");
  const slug = slugify(str(form, "slug") || `${title}-${starts.slice(0, 10)}`);
  const r = await O.createEvent(v.id, org.id, {
    slug, title, type: str(form, "type") || "music", summary: str(form, "summary").slice(0, 300), description: str(form, "description").slice(0, 10000), city: str(form, "city"),
    country: str(form, "country") || org.country_code, venue: str(form, "venue"), address: str(form, "address"), timezone: tz, startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString(),
    currency: org.currency, feeModel: ["buyer_pays", "organiser_absorbs", "fee_inclusive"].includes(str(form, "fee_model")) ? str(form, "fee_model") : "buyer_pays", capacity, refundPolicy: str(form, "refund_policy").slice(0, 2000),
  });
  if (!r.ok) back(path, "error", r.message.includes("unique") || r.message.includes("duplicate") ? "That event address is taken — change the title or address." : r.message);
  redirect(`${base}/events/${r.data}?ok=${encodeURIComponent("Draft created. Add ticket types, then submit for review.")}`);
}

/** "2026-03-14T19:00" in an IANA zone → UTC Date. */
/** Optional "on sale from / until" fields, entered in the event's local time. */
function salesWindow(form: FormData, tz: string): { start: Date | null; end: Date | null } | { error: string } {
  const s = str(form, "sales_start"), en = str(form, "sales_end");
  const start = s ? zonedToUtc(s, tz) : null, end = en ? zonedToUtc(en, tz) : null;
  if ((start && Number.isNaN(start.getTime())) || (end && Number.isNaN(end.getTime()))) return { error: "Enter valid sales dates." };
  if (start && end && !(end > start)) return { error: "Sales must close after they open." };
  return { start, end };
}

function zonedToUtc(local: string, tz: string) {
  const guess = new Date(local + "Z");
  if (Number.isNaN(guess.getTime())) return new Date(NaN);
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(guess);
  const g = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asIfUtc = Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"), g("second"));
  return new Date(guess.getTime() - (asIfUtc - guess.getTime()));
}

export async function eventAction(form: FormData) {
  const { v, org, base } = await guard(form, "organiser");
  const eventId = uuid(str(form, "event"));
  const tab = str(form, "tab") || "tickets";
  const path = `${base}/events/${eventId}?tab=${tab}`;
  const e = await O.eventForOrganiser(v.id, eventId);
  if (!e || e.event.organisation_id !== org.id) back(base, "error", "Event not found.");
  const op = str(form, "op");
  let r: { ok: boolean; message?: string } = { ok: false, message: "Unknown action." };
  let msg = "Saved.";
  if (op === "design") {
    const bg = normaliseHex(str(form, "bg")), accent = normaliseHex(str(form, "accent"));
    const reset = str(form, "reset") === "1";
    r = await O.saveTicketDesign(v.id, eventId, {
      bg: reset || bg === DEFAULT_TICKET_BG ? null : bg, accent: reset || accent === DEFAULT_TICKET_ACCENT ? null : accent,
      message: reset ? "" : str(form, "message").replace(/\s+/g, " ").slice(0, MAX_TICKET_MESSAGE), showCover: reset ? true : form.get("show_cover") === "on",
      qrText: reset ? "" : str(form, "qr_text"),
    });
    msg = reset ? "Ticket design reset to the Aisle & Arena default." : "Ticket design saved. Every ticket for this event now uses it, including tickets already sold.";
  } else if (op === "ticket_type") {
    const price = minor(form, "price", currencyExponent(e.event.currency));
    const capacity = num(form, "capacity") ?? 0;
    if (price === null || Number.isNaN(price) || price < 0 || capacity < 1) back(path, "error", "Enter a price (0 for free) and capacity.");
    const win = salesWindow(form, e.event.timezone);
    if ("error" in win) back(path, "error", win.error);
    r = await O.addTicketType(v.id, eventId, { name: str(form, "name"), description: str(form, "description"), price, currency: e.event.currency, capacity, maxPerOrder: Math.max(1, Math.min(20, num(form, "max_per_order") ?? 10)), admissions: Math.max(1, Math.min(20, num(form, "admissions") ?? 1)), visibility: str(form, "visibility") === "hidden" ? "hidden" : "public", salesStart: win.start, salesEnd: win.end });
    msg = "Ticket type added.";
  } else if (op === "sales_window") {
    const typeId = uuid(str(form, "type"));
    const win = salesWindow(form, e.event.timezone);
    if ("error" in win) back(path, "error", win.error);
    r = await O.setTicketSalesWindow(v.id, typeId, eventId, win.start, win.end);
    msg = "Sales window updated.";
  } else if (op === "comps") {
    const typeId = uuid(str(form, "type"));
    if (!e.types.some((t) => t.id === typeId)) back(path, "error", "Choose a ticket type.");
    const d = await O.issueComplimentary(v.id, typeId, { name: str(form, "name"), email: str(form, "email").toLowerCase(), quantity: Math.floor(num(form, "quantity") ?? 1) });
    r = d; if (d.ok) msg = "Complimentary tickets issued. The guest sees them under My tickets when they sign in with that email.";
  } else if (op === "seats") {
    const typeId = uuid(str(form, "type"));
    if (!e.types.some((t) => t.id === typeId)) back(path, "error", "Choose a ticket type.");
    const rows = Math.floor(num(form, "rows") ?? 0), perRow = Math.floor(num(form, "per_row") ?? 0);
    const accessibleRows = str(form, "accessible").toUpperCase().split(/[\s,]+/).filter((x) => /^[A-Z]$/.test(x));
    const d = await O.addSeatBlock(v.id, typeId, { section: str(form, "section").slice(0, 40), rows, perRow, accessibleRows });
    r = d; if (d.ok) msg = `Seats laid out. This ticket type now has ${d.data} seats.`;
  } else if (op === "gate") { r = await O.addGate(v.id, eventId, str(form, "name") || "Main gate"); msg = "Gate added."; }
  else if (op === "promo") {
    const kind = str(form, "kind") === "fixed" ? "fixed" : "percent";
    const value = kind === "fixed" ? minor(form, "value", currencyExponent(e.event.currency)) : num(form, "value");
    if (!value || value <= 0 || (kind === "percent" && value > 100)) back(path, "error", "Enter a valid discount.");
    r = await O.addPromo(v.id, eventId, { code: str(form, "code").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 30), kind, value, maxUses: num(form, "max_uses") });
    msg = "Promo code created.";
  } else if (op === "staff") { r = await O.addGateStaff(v.id, eventId, str(form, "email").toLowerCase(), str(form, "gate") ? uuid(str(form, "gate")) : null); msg = "Gate staff added. They can open the scanner after signing in."; }
  else if (op === "device") { const d = await O.addDevice(v.id, eventId, str(form, "label") || "Scanner"); r = d; if (d.ok) msg = `Device registered. Pairing code: ${d.data}`; }
  else if (["submit", "pause", "resume", "postpone"].includes(op)) {
    r = await O.setEventStatus(v.id, eventId, op as "submit" | "pause" | "resume" | "postpone");
    msg = { submit: "Submitted for review. Our team checks events before tickets go on sale (usually within one working day).", pause: "Sales paused.", resume: "Sales resumed.", postpone: "Event marked as postponed. Ticket holders keep their tickets; announce the new date." }[op]!;
  } else if (op === "announce") {
    const title = str(form, "title"), body = str(form, "body");
    if (!title || body.length < 5) back(path, "error", "Write a title and message.");
    const a = await O.announce(v.id, eventId, title.slice(0, 120), body.slice(0, 2000)); r = a;
    if (a.ok) msg = `Announcement saved for ${a.data} ticket holders.`;
  } else if (op === "cancel") {
    if (str(form, "confirm_title") !== e.event.title) back(path, "error", "Type the event title exactly to confirm cancellation.");
    const c = await F.cancelEventAndRefund(v.id, eventId); r = c;
    msg = "Event cancelled. All ticket holders are refunded in full and notified.";
  }
  back(path, r.ok ? "ok" : "error", r.ok ? msg : (r.message ?? "That did not work."));
}

// Photos ---------------------------------------------------------------------------
export async function photoAction(form: FormData) {
  const portal = str(form, "portal") === "organiser" ? "organiser" : "vendor";
  const { v, org, base } = await guard(form, portal);
  const listingId = str(form, "listing") ? uuid(str(form, "listing")) : undefined;
  const eventId = str(form, "event") ? uuid(str(form, "event")) : undefined;
  const g = str(form, "gallery");
  const gallery = eventId && (g === "recap" || g === "ticket_logo") ? g : "promo";
  const path = dest(form, portal === "organiser" ? `${base}/events/${eventId}?tab=${gallery === "recap" ? "after" : gallery === "ticket_logo" ? "design" : "photos"}` : `${base}/listings?edit=${listingId}`);
  const op = str(form, "op");
  let r: { ok: boolean; message?: string };
  if (op === "remove") r = await O.removePhoto(v.id, org.id, uuid(str(form, "media")));
  else if (op === "cover") r = await O.makeCoverPhoto(v.id, org.id, uuid(str(form, "media")));
  else {
    const file = form.get("photo");
    if (!(file instanceof File)) back(path, "error", "Choose a photo to upload.");
    const alt = str(form, "alt");
    if (alt.length < 3) back(path, "error", "Describe the photo in a few words — it helps people using screen readers and search.");
    r = await O.addPhoto(v.id, org.id, { listingId, eventId }, file as File, alt, gallery);
  }
  if (r.ok && eventId) {
    const slug = await O.eventSlug(org.id, eventId);
    invalidateCatalogue();
    if (slug) revalidatePath("/[lang]/events/[facet]/[slug]", "page");
  }
  const done = gallery === "ticket_logo" ? (op === "remove" ? "Logo removed from your tickets." : "Logo added to your tickets.") : op === "remove" ? "Photo removed." : op === "cover" ? "Cover photo set." : "Photo added.";
  back(path, r.ok ? "ok" : "error", r.ok ? done : r.message ?? "Something went wrong.");
}

export async function saveVendorProfileAction(form: FormData) {
  const { v, org, base } = await guard(form, "vendor");
  const path = dest(form, `${base}/settings`);
  const about = str(form, "about");
  if (about.length < 40) back(path, "error", "Tell customers a little more about your business (at least a couple of sentences).");
  const policy = ["flexible", "moderate", "strict"].includes(str(form, "policy")) ? str(form, "policy") : "moderate";
  const deposit = Math.max(0, Math.min(100, Math.round(num(form, "deposit") ?? 30)));
  const hours = num(form, "response");
  const languages = str(form, "languages").toLowerCase().split(/[\s,]+/).filter((x) => /^[a-z]{2,3}$/.test(x)).slice(0, 10);
  const r = await O.saveVendorProfile(v.id, org.id, { about: about.slice(0, 4000), policy, deposit, responseHours: hours && hours > 0 ? Math.min(168, Math.round(hours)) : null, languages: languages.length ? languages : ["en"] });
  back(path, r.ok ? "ok" : "error", r.ok ? "Profile saved." : r.message);
}

// Availability calendar -----------------------------------------------------------
export async function setAvailabilityAction(form: FormData) {
  const { v, org, base } = await guard(form, "vendor");
  const month = /^\d{4}-\d{2}$/.test(str(form, "m")) ? str(form, "m") : "";
  const path = `${base}/calendar${month ? `?m=${month}` : ""}`;
  const from = str(form, "from");
  const days = daysBetween(from, str(form, "to") || from);
  if (!days) back(path, "error", "Choose a start date and an end date no more than 92 days apart.");
  const raw = str(form, "state");
  const state = raw === "blocked" || raw === "tentative" ? raw : "available";
  const r = await A.setDays(v.id, org.id, days!, state, str(form, "note"));
  if (r.ok) revalidatePath("/[lang]/venues/[location]/[slug]", "page");
  const label = state === "available" ? "marked available" : state === "blocked" ? "marked unavailable" : "marked provisional";
  back(path, r.ok ? "ok" : "error", r.ok ? `${days!.length === 1 ? "1 day" : `${days!.length} days`} ${label}.` : r.message);
}
