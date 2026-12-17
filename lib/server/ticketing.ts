import "server-only";
import type { PoolClient } from "pg";
import { resolveFeeRule, type FeeRule } from "@/modules/fees/engine";
import { credentialHash, issueCredential, verifyCredential } from "@/modules/ticketing/credentials";
import { asService, asUser, dbErrorMessage, many, one } from "./db";
import { publicKeys, signingKey } from "./keys";

export type DbEvent = {
  id: string; slug: string; title: string; organisation_id: string; org_name: string; org_slug: string; city: string; country_code: string;
  venue_name: string; address: string; timezone: string; starts_at: Date; ends_at: Date; currency: string; fee_model: string;
  capacity: number; sold: number; held: number; status: string; sales_paused: boolean; is_demo: boolean; summary: string; description: string; refund_policy: string; type: string;
  allow_transfers: boolean; allow_reentry: boolean;
};
export type DbTicketType = {
  id: string; name: string; description: string; price: number; currency: string; capacity: number; sold: number; held: number;
  min_per_order: number; max_per_order: number; admissions_per_ticket: number; sales_start: Date | null; sales_end: Date | null; visibility: string;
};

const eventSelect = `select e.*, o.name as org_name, o.slug as org_slug from public.public_events e join public.organisations o on o.id = e.organisation_id`;

export async function getEventBySlug(slug: string, uid: string | null = null) {
  return asUser(uid, async (c) => {
    const e = await one<DbEvent>(c, `${eventSelect} where e.slug = $1`, [slug]);
    if (!e) return null;
    const types = await many<DbTicketType>(c, "select * from public.ticket_types where event_id = $1 order by position, price", [e.id]);
    return { event: e, types };
  });
}

/** Resolve the ticket fee rule (snapshotted on the order). Returns basis points. */
export async function ticketFeeBps(c: PoolClient, orgId: string, category: string, currency: string): Promise<number> {
  const rules = await many<FeeRule>(c, `select id, kind, scope, scope_value as "scopeValue", pct_bps as "pctBps", fixed_amount as "fixedAmount", currency, cap, floor,
      effective_from::text as "effectiveFrom", effective_to::text as "effectiveTo" from public.fee_rules where kind = 'ticket_fee'`);
  return resolveFeeRule(rules, { kind: "ticket_fee", organisationId: orgId, category, currency })?.pctBps ?? 600;
}

export async function createOrder(p: { uid: string | null; eventId: string; lines: { ticket_type_id: string; quantity: number }[]; email: string; name: string; phone?: string; promo?: string }) {
  try {
    const orderId = await asService(async (c) => {
      const e = await one<{ organisation_id: string; type: string; currency: string }>(c, "select organisation_id, type, currency from public.public_events where id = $1", [p.eventId]);
      if (!e) throw new Error("Event not found");
      const bps = await ticketFeeBps(c, e.organisation_id, e.type, e.currency);
      const r = await one<{ id: string }>(c, "select public.create_ticket_order($1, $2::jsonb, $3, $4, $5, $6, $7) as id",
        [p.eventId, JSON.stringify(p.lines), p.email, p.name, p.phone ?? null, bps, p.promo ?? null]);
      return r!.id;
    }, p.uid);
    return { ok: true as const, orderId };
  } catch (e) {
    return { ok: false as const, message: dbErrorMessage(e) };
  }
}

/** Free orders are fulfilled immediately (no payment). */
export async function fulfilFreeOrder(orderId: string) {
  return asService(async (c) => {
    const o = await one<{ total: number; status: string }>(c, "select total, status::text from public.ticket_orders where id = $1", [orderId]);
    if (!o || o.total !== 0) throw new Error("Not a free order");
    await c.query("select public.fulfil_ticket_order($1)", [orderId]);
    await issueTicketCredentials(c, orderId);
  });
}

export type OrderView = {
  id: string; reference: string; status: string; total: number; face_total: number; fee_total: number; discount_total: number; currency: string;
  hold_expires_at: Date; buyer_email: string; buyer_name: string; buyer_id: string | null; event_slug: string; event_title: string; starts_at: Date; venue_name: string; is_demo: boolean;
  items: { name: string; quantity: number; unit_face: number; unit_fee: number }[];
};

/** Orders are fetched by id (unguessable UUID) — the id acts as the guest's claim token. */
export async function getOrder(orderId: string): Promise<OrderView | null> {
  if (!/^[0-9a-f-]{36}$/.test(orderId)) return null;
  return asService(async (c) => {
    await c.query("select public.release_expired_holds()");
    const o = await one<OrderView>(c, `select o.id, o.reference, o.status::text, o.total, o.face_total, o.fee_total, o.discount_total, o.currency, o.hold_expires_at, o.buyer_email, o.buyer_name, o.buyer_id,
        e.slug as event_slug, e.title as event_title, e.starts_at, e.venue_name, o.is_demo
        from public.ticket_orders o join public.public_events e on e.id = o.event_id where o.id = $1`, [orderId]);
    if (!o) return null;
    o.items = await many(c, `select t.name, i.quantity, i.unit_face, i.unit_fee from public.ticket_order_items i join public.ticket_types t on t.id = i.ticket_type_id where i.order_id = $1`, [orderId]);
    return o;
  });
}

/** Deterministic credential: same ticket + version + issue time → same token and hash. */
export function credentialFor(t: { id: string; event_id: string; credential_version: number; created_at: Date }) {
  return issueCredential(signingKey(), t.id, t.event_id, t.credential_version, t.created_at.getTime());
}

export async function issueTicketCredentials(c: PoolClient, orderId: string) {
  const tickets = await many<{ id: string; event_id: string; credential_version: number; created_at: Date }>(
    c, "select id, event_id, credential_version, created_at from public.tickets where order_id = $1 and credential_hash is null and status = 'valid'", [orderId]);
  for (const t of tickets) await c.query("update public.tickets set credential_hash = $2 where id = $1", [t.id, credentialHash(credentialFor(t))]);
}

export type TicketView = {
  id: string; status: string; holder_name: string; credential_version: number; created_at: Date; event_id: string; checked_in_at: Date | null;
  type_name: string; event_title: string; event_slug: string; starts_at: Date; venue_name: string; order_reference: string; transferable: boolean; is_demo: boolean;
  pending_transfer: string | null;
};

/** Holder-scoped by the WHERE clause; read with the service role because a transferred ticket's order belongs to someone else. */
export async function myTickets(uid: string) {
  return asService((c) => many<TicketView>(c, `select t.id, t.status::text, t.holder_name, t.credential_version, t.created_at, t.event_id, t.checked_in_at, tt.name as type_name,
      e.title as event_title, e.slug as event_slug, e.starts_at, e.venue_name, o.reference as order_reference, (tt.transferable and e.allow_transfers) as transferable, t.is_demo,
      (select to_email from public.ticket_transfers x where x.ticket_id = t.id and x.status = 'pending') as pending_transfer
      from public.tickets t join public.ticket_types tt on tt.id = t.ticket_type_id join public.public_events e on e.id = t.event_id join public.ticket_orders o on o.id = t.order_id
      where t.holder_id = $1 order by e.starts_at, t.created_at`, [uid]));
}

/** Link guest orders bought with this email to the account (magic claim on sign-in). */
export async function claimGuestOrders(uid: string, email: string) {
  await asService(async (c) => {
    await c.query("update public.ticket_orders set buyer_id = $1 where buyer_id is null and buyer_email = $2", [uid, email]);
    await c.query("update public.tickets set holder_id = $1 where holder_id is null and holder_email = $2", [uid, email]);
  });
}

export type ScanResult = { accepted: boolean; reason: string; holder?: string; ticket_type?: string; first_scan_at?: string | null; first_scan_gate?: string | null };

/** Verify signature, then the atomic check-in statement decides. */
export async function scanToken(uid: string, eventId: string, token: string, gateId: string | null, deviceId: string | null): Promise<ScanResult> {
  const v = verifyCredential(token, publicKeys());
  if (!v.ok) {
    await asService((c) => c.query("insert into public.ticket_scans (event_id, gate_id, device_id, staff_id, accepted, reason) values ($1, $2, $3, $4, false, $5)", [eventId, gateId, deviceId, uid, `invalid_${v.reason}`]));
    return { accepted: false, reason: v.reason === "bad_signature" ? "forged" : "unreadable" };
  }
  if (v.payload.e !== eventId) {
    await asService((c) => c.query("insert into public.ticket_scans (ticket_id, event_id, gate_id, device_id, staff_id, accepted, reason) values ($1, $2, $3, $4, $5, false, 'wrong_event')", [v.payload.t, eventId, gateId, deviceId, uid]));
    return { accepted: false, reason: "wrong_event" };
  }
  return asUser(uid, async (c) => (await one<{ r: ScanResult }>(c, "select public.check_in_ticket($1, $2, $3, $4, $5) as r", [v.payload.t, eventId, v.payload.v, gateId, deviceId]))!.r);
}

/** Manual lookup at the gate: by name, email or order reference. */
export async function lookupTickets(uid: string, eventId: string, q: string) {
  return asUser(uid, (c) => many<{ id: string; holder_name: string; status: string; type_name: string; reference: string; credential_version: number }>(c,
    `select t.id, t.holder_name, t.status::text, tt.name as type_name, o.reference, t.credential_version from public.tickets t
       join public.ticket_types tt on tt.id = t.ticket_type_id join public.ticket_orders o on o.id = t.order_id
      where t.event_id = $1 and t.status in ('valid', 'checked_in') and (t.holder_name ilike $2 or t.holder_email ilike $2 or o.reference ilike $2 or o.buyer_phone ilike $2)
      order by t.holder_name limit 20`, [eventId, `%${q.trim()}%`]));
}

export async function manualCheckIn(uid: string, eventId: string, ticketId: string, gateId: string | null) {
  return asUser(uid, async (c) => {
    const t = await one<{ credential_version: number }>(c, "select credential_version from public.tickets where id = $1", [ticketId]);
    if (!t) return { accepted: false, reason: "not_found" } as ScanResult;
    return (await one<{ r: ScanResult }>(c, "select public.check_in_ticket($1, $2, $3, $4, null) as r", [ticketId, eventId, t.credential_version, gateId]))!.r;
  });
}

export async function attendance(uid: string, eventId: string) {
  return asUser(uid, async (c) => {
    const totals = await one<{ issued: number; checked_in: number }>(c, `select count(*) filter (where status in ('valid', 'checked_in'))::int as issued, count(*) filter (where status = 'checked_in')::int as checked_in from public.tickets where event_id = $1`, [eventId]);
    const byGate = await many<{ gate: string; n: number }>(c, `select coalesce(g.name, 'Unassigned') as gate, count(*)::int as n from public.tickets t left join public.gates g on g.id = t.gate_id where t.event_id = $1 and t.status = 'checked_in' group by 1 order by 2 desc`, [eventId]);
    const byType = await many<{ name: string; issued: number; checked_in: number }>(c, `select tt.name, count(*) filter (where t.status in ('valid', 'checked_in'))::int as issued, count(*) filter (where t.status = 'checked_in')::int as checked_in
        from public.tickets t join public.ticket_types tt on tt.id = t.ticket_type_id where t.event_id = $1 group by tt.name, tt.position order by tt.position`, [eventId]);
    const perMinute = await one<{ n: number }>(c, "select count(*)::int as n from public.ticket_scans where event_id = $1 and accepted and at > now() - interval '1 minute'", [eventId]);
    const recent = await many<{ at: Date; accepted: boolean; reason: string; gate: string | null; holder: string | null }>(c, `select s.at, s.accepted, s.reason, g.name as gate, t.holder_name as holder from public.ticket_scans s
        left join public.gates g on g.id = s.gate_id left join public.tickets t on t.id = s.ticket_id where s.event_id = $1 order by s.at desc limit 15`, [eventId]);
    return { ...totals!, byGate, byType, perMinute: perMinute!.n, recent };
  });
}

/** Offline pack: signed list of ticket ids, versions and statuses for one device (Stage 8b). */
export async function offlinePack(uid: string, eventId: string) {
  const rows = await asUser(uid, (c) => many<{ id: string; v: number; s: string; n: string; tt: string }>(c,
    `select t.id, t.credential_version as v, t.status::text as s, t.holder_name as n, tt.name as tt from public.tickets t join public.ticket_types tt on tt.id = t.ticket_type_id
     where t.event_id = $1 and t.status in ('valid', 'checked_in', 'superseded', 'revoked', 'refunded')`, [eventId]));
  const { sign } = await import("node:crypto");
  const body = JSON.stringify({ e: eventId, at: Date.now(), tickets: rows });
  const signature = sign(null, Buffer.from(body), signingKey().privateKey).toString("base64url");
  return { body, signature, keyId: signingKey().keyId };
}

export function publicKeysForScanner() {
  return Object.fromEntries(Object.entries(publicKeys()).map(([k, v]) => [k, v.export({ type: "spki", format: "der" }).toString("base64")]));
}
