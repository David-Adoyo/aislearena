/**
 * Database integration tests (masterplan F3 must-pass edge cases) against a real
 * Postgres. Skipped unless TEST_DATABASE=1 (npm run test:db). Needs Postgres at
 * PGHOST/PGPORT (default 127.0.0.1:54322); recreates the `aisle_arena_test` database.
 */
import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const enabled = process.env.TEST_DATABASE === "1";
const port = process.env.PGPORT ?? "54322";
const url = `postgres://postgres@127.0.0.1:${port}/aisle_arena_test`;
process.env.DATABASE_URL = url;
delete process.env.RESEND_API_KEY;
delete process.env.APP_ENVIRONMENT;

const id = (s: string) => {
  const h = createHash("md5").update(`aa-demo:${s}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const U = { customer: id("user:customer"), vendor: id("user:vendor"), organiser: id("user:organiser"), finance: id("user:finance"), ops: id("user:ops"), supply: id("user:supply") };

describe.skipIf(!enabled)("platform integration", () => {
  let db: typeof import("@/lib/server/db");
  let ticketing: typeof import("@/lib/server/ticketing");
  let payments: typeof import("@/lib/server/payments");
  let bookings: typeof import("@/lib/server/bookings");
  let finance: typeof import("@/lib/server/finance");
  let org: typeof import("@/lib/server/organisations");
  let eventId: string;
  let typeId: string;

  beforeAll(async () => {
    execSync(`PGPORT=${port} scripts/db-reset.sh aisle_arena_test`, { stdio: "pipe" });
    execSync(`npx tsx scripts/seed.ts`, { stdio: "pipe", env: { ...process.env, DATABASE_URL: url } });
    db = await import("@/lib/server/db");
    ticketing = await import("@/lib/server/ticketing");
    payments = await import("@/lib/server/payments");
    bookings = await import("@/lib/server/bookings");
    finance = await import("@/lib/server/finance");
    org = await import("@/lib/server/organisations");
    // A dedicated small event: 50 tickets.
    const orgId = id("org:sample-nairobi-sound-society");
    eventId = (await db.asService((c) => db.one<{ id: string }>(c, `insert into public.public_events (organisation_id, slug, title, type, city, country_code, venue_name, timezone, starts_at, ends_at, currency, capacity, status, is_demo)
      values ($1, 'test-last-fifty', 'Last Fifty (Test)', 'music', 'nairobi', 'KE', 'Test Hall', 'Africa/Nairobi', now() + interval '10 days', now() + interval '10 days 4 hours', 'KES', 1000, 'published', true) returning id`, [orgId])))!.id;
    typeId = (await db.asService((c) => db.one<{ id: string }>(c, "insert into public.ticket_types (event_id, name, price, currency, capacity, max_per_order) values ($1, 'Regular', 250000, 'KES', 50, 10) returning id", [eventId])))!.id;
    await db.asService((c) => c.query("insert into public.gates (event_id, name) values ($1, 'Gate A'), ($1, 'Gate B')", [eventId]));
    await db.asService((c) => c.query("insert into public.gate_staff (event_id, user_id) values ($1, $2)", [eventId, U.organiser]));
  });

  afterAll(async () => {
    await db?.pool().end();
  });

  it("500 concurrent buyers for 50 tickets → exactly 50 held, zero oversell", async () => {
    const attempts = Array.from({ length: 500 }, (_, i) =>
      ticketing.createOrder({ uid: null, eventId, lines: [{ ticket_type_id: typeId, quantity: 1 }], email: `buyer${i}@example.test`, name: `Buyer ${i}` }));
    const results = await Promise.all(attempts);
    expect(results.filter((r) => r.ok).length).toBe(50);
    const t = await db.asService((c) => db.one<{ held: number; sold: number; capacity: number }>(c, "select held, sold, capacity from public.ticket_types where id = $1", [typeId]));
    expect(t!.held + t!.sold).toBe(50);
    // Release everything for the following tests.
    await db.asService((c) => c.query("update public.inventory_holds set expires_at = now() - interval '1 second' where order_id in (select id from public.ticket_orders where event_id = $1)", [eventId]));
    await db.asService((c) => c.query("update public.ticket_orders set hold_expires_at = now() - interval '1 second' where event_id = $1", [eventId]));
    await db.asService((c) => c.query("select public.release_expired_holds()"));
    const after = await db.asService((c) => db.one<{ held: number }>(c, "select held from public.ticket_types where id = $1", [typeId]));
    expect(after!.held).toBe(0);
  });

  let orderId: string;
  it("duplicate callbacks ×3 → one payment, one journal; ledger balances", async () => {
    const o = await ticketing.createOrder({ uid: U.customer, eventId, lines: [{ ticket_type_id: typeId, quantity: 2 }], email: "customer@demo.aisleandarena.test", name: "Sample Customer" });
    expect(o.ok).toBe(true);
    orderId = (o as { orderId: string }).orderId;
    const start = await payments.startPayment({ uid: U.customer, target: { ticketOrderId: orderId }, method: "mpesa", phone: "0712345678", idempotencyKey: "k-ticket-1", returnPath: "/" });
    expect(start.ok).toBe(true);
    const ref = (start as { reference: string }).reference;
    // Same idempotency key → same intent, no second charge.
    const again = await payments.startPayment({ uid: U.customer, target: { ticketOrderId: orderId }, method: "mpesa", phone: "0712345678", idempotencyKey: "k-ticket-1", returnPath: "/" });
    expect((again as { intentId: string }).intentId).toBe((start as { intentId: string }).intentId);
    expect(await payments.confirmIntent({ provider: "sandbox", reference: ref })).toBe("pending");
    await payments.simulateSandbox(ref, "succeeded");
    const outcomes = await Promise.all([1, 2, 3].map(() => payments.confirmIntent({ provider: "sandbox", reference: ref })));
    expect(outcomes.filter((x) => x === "succeeded").length).toBe(1);
    const counts = await db.asService((c) => db.one<{ p: number; j: number; t: number }>(c, `select (select count(*)::int from public.payments p join public.payment_intents i on i.id = p.intent_id where i.ticket_order_id = $1) as p,
        (select count(*)::int from public.ledger_journals where source_type = 'ticket_order' and source_id = $1::text) as j,
        (select count(*)::int from public.tickets where order_id = $1 and credential_hash is not null) as t`, [orderId]));
    expect(counts).toEqual({ p: 1, j: 1, t: 2 });
    const tb = await finance.trialBalanceTotals();
    for (const row of tb) expect(row.debits).toBe(row.credits);
  });

  it("webhooks with a bad signature are stored and rejected", async () => {
    const r = await payments.handleWebhook("sandbox", { headers: { "x-sandbox-signature": "nope" }, body: JSON.stringify({ reference: "X", outcome: "succeeded" }) });
    expect(r.status).toBe(401);
    const stored = await db.asService((c) => db.one<{ n: number }>(c, "select count(*)::int as n from public.payment_webhook_events where signature_valid = false"));
    expect(stored!.n).toBeGreaterThan(0);
  });

  it("two gates scan one ticket at once → exactly one accepted", async () => {
    const t = await db.asService((c) => db.one<{ id: string; event_id: string; credential_version: number; created_at: Date }>(c, "select id, event_id, credential_version, created_at from public.tickets where order_id = $1 order by admission_index limit 1", [orderId]));
    const token = ticketing.credentialFor(t!);
    const gates = await db.asService((c) => db.many<{ id: string }>(c, "select id from public.gates where event_id = $1 order by name", [eventId]));
    const [a, b] = await Promise.all([ticketing.scanToken(U.organiser, eventId, token, gates[0]!.id, null), ticketing.scanToken(U.organiser, eventId, token, gates[1]!.id, null)]);
    expect([a.accepted, b.accepted].filter(Boolean).length).toBe(1);
    const rejected = a.accepted ? b : a;
    expect(rejected.reason).toBe("already_checked_in");
    expect(rejected.first_scan_gate).toBeTruthy();
  });

  it("forged and wrong-event credentials are rejected; non-staff cannot scan", async () => {
    expect((await ticketing.scanToken(U.organiser, eventId, "AA1.e30.AAAA", null, null)).accepted).toBe(false);
    const t = await db.asService((c) => db.one<{ id: string; event_id: string; credential_version: number; created_at: Date }>(c, "select id, event_id, credential_version, created_at from public.tickets where order_id = $1 order by admission_index offset 1 limit 1", [orderId]));
    await expect(ticketing.scanToken(U.customer, eventId, ticketing.credentialFor(t!), null, null)).rejects.toThrow(/not authorised/);
  });

  it("offline sync: admits once, retries are harmless, conflicts are recorded", async () => {
    const o = await ticketing.createOrder({ uid: U.customer, eventId, lines: [{ ticket_type_id: typeId, quantity: 2 }], email: "customer@demo.aisleandarena.test", name: "Offline Pair" });
    const oid = (o as { orderId: string }).orderId;
    const st = await payments.startPayment({ uid: U.customer, target: { ticketOrderId: oid }, method: "card", email: "customer@demo.aisleandarena.test", idempotencyKey: "k-offline", returnPath: "/" });
    await payments.simulateSandbox((st as { reference: string }).reference, "succeeded");
    await payments.confirmIntent({ provider: "sandbox", reference: (st as { reference: string }).reference });
    const pack = await ticketing.offlinePack(U.organiser, eventId, null, "Test scanner");
    const body = JSON.parse(pack.body) as { d: string; tickets: { id: string; v: number; s: string }[] };
    expect(body.d).toBe(pack.device);
    const mine = await db.asService((c) => db.many<{ id: string }>(c, "select id from public.tickets where order_id = $1", [oid]));
    const valid = body.tickets.filter((t) => t.s === "valid" && mine.some((m) => m.id === t.id));
    expect(valid.length).toBe(2);
    const [a, b] = [valid[0]!, valid[1]!];
    // b is admitted online at another gate before the offline device syncs.
    const tb = await db.asService((c) => db.one<{ id: string; event_id: string; credential_version: number; created_at: Date }>(c, "select id, event_id, credential_version, created_at from public.tickets where id = $1", [b.id]));
    expect((await ticketing.scanToken(U.organiser, eventId, ticketing.credentialFor(tb!), null, null)).accepted).toBe(true);
    const t0 = Date.now() - 60_000;
    const scans = [
      { ticketId: a.id, version: a.v, deviceTime: new Date(t0).toISOString(), deviceSeq: 1, gateId: null },
      { ticketId: a.id, version: a.v, deviceTime: new Date(t0 + 1000).toISOString(), deviceSeq: 2, gateId: null },
      { ticketId: b.id, version: b.v, deviceTime: new Date(t0 + 2000).toISOString(), deviceSeq: 3, gateId: null },
    ];
    const r1 = await ticketing.syncOfflineScans(U.organiser, eventId, pack.device, scans);
    expect(r1).toMatchObject({ accepted: 1, conflicts: 2 });
    const r2 = await ticketing.syncOfflineScans(U.organiser, eventId, pack.device, scans);
    expect(r2.accepted).toBe(0);
    const n = await db.asService((c) => db.one<{ ok: number; conflicts: number }>(c, "select count(*) filter (where accepted)::int as ok, count(*) filter (where conflict)::int as conflicts from public.ticket_scans where device_id = $1", [pack.device]));
    expect(n).toEqual({ ok: 1, conflicts: 2 });
    await expect(ticketing.offlinePack(U.customer, eventId, null, "x")).rejects.toThrow(/not authorised/);
  });

  it("reserved seating: a seat sells once, best-available fills the rest, transfers keep the seat", async () => {
    const seated = (await db.asService((c) => db.one<{ id: string }>(c, "insert into public.ticket_types (event_id, name, price, currency, capacity, max_per_order) values ($1, 'Stalls', 0, 'KES', 1, 4) returning id", [eventId])))!.id;
    // Only org owners/admins may lay out seats.
    await expect(db.asUser(U.customer, (c) => c.query("select public.create_seat_block($1, 'Stalls', 1, 3, '{}')", [seated]))).rejects.toThrow(/not authorised/);
    const n = await db.asUser(U.organiser, async (c) => (await db.one<{ n: number }>(c, "select public.create_seat_block($1, 'Stalls', 1, 3, '{}') as n", [seated]))!.n);
    expect(n).toBe(3);
    const seats = await ticketing.eventSeats(eventId);
    const a1 = seats.find((x) => x.ticket_type_id === seated && x.seat_number === 1)!;
    // Two buyers race for seat A1: exactly one gets it.
    const race = await Promise.all([1, 2].map((i) => ticketing.createOrder({ uid: null, eventId, lines: [{ ticket_type_id: seated, quantity: 1 }], email: `seat${i}@example.test`, name: `Seat ${i}`, seats: [a1.id] })));
    expect(race.filter((r) => r.ok).length).toBe(1);
    expect(race.find((r) => !r.ok)!.message).toMatch(/just taken/);
    const won = race.find((r) => r.ok) as { orderId: string };
    await ticketing.fulfilFreeOrder(won.orderId);
    // A second order picks no seats: it gets the best available (A2).
    const auto = await ticketing.createOrder({ uid: U.customer, eventId, lines: [{ ticket_type_id: seated, quantity: 1 }], email: "customer@demo.aisleandarena.test", name: "Auto Seat" });
    await ticketing.fulfilFreeOrder((auto as { orderId: string }).orderId);
    const labels = await db.asService((c) => db.many<{ seat: string; order_id: string; id: string }>(c, "select public.seat_label(seat_id) as seat, order_id, id from public.tickets where ticket_type_id = $1 order by created_at", [seated]));
    expect(labels.map((l) => l.seat)).toEqual(["Stalls · Row A · Seat 1", "Stalls · Row A · Seat 2"]);
    // Transfer keeps the seat on the new ticket.
    const mine = labels[1]!;
    await db.asUser(U.customer, (c) => c.query("insert into public.ticket_transfers (ticket_id, from_user, to_email) values ($1, $2, 'vendor@demo.aisleandarena.test')", [mine.id, U.customer]));
    const tr = await db.asService((c) => db.one<{ id: string }>(c, "select id from public.ticket_transfers where ticket_id = $1", [mine.id]));
    // With a transfer pending, both sides can still list their tickets and transfers (the read policy calls auth_email()).
    const sent = await db.asUser(U.customer, (c) => db.many(c, "select id from public.ticket_transfers where status = 'pending'"));
    expect(sent.length).toBeGreaterThan(0);
    const incoming = await db.asUser(U.vendor, (c) => db.many<{ id: string }>(c, "select id from public.ticket_transfers where status = 'pending'"));
    expect(incoming.map((x) => x.id)).toContain(tr!.id);
    const newId = await db.asUser(U.vendor, async (c) => (await db.one<{ id: string }>(c, "select public.accept_ticket_transfer($1) as id", [tr!.id]))!.id);
    const moved = await db.asService((c) => db.one<{ seat: string }>(c, "select public.seat_label(seat_id) as seat from public.tickets where id = $1", [newId]));
    expect(moved!.seat).toBe("Stalls · Row A · Seat 2");
  });

  it("transferred ticket's old QR is rejected as superseded", async () => {
    const t = await db.asService((c) => db.one<{ id: string; event_id: string; credential_version: number; created_at: Date }>(c, "select id, event_id, credential_version, created_at from public.tickets where order_id = $1 and status = 'valid' limit 1", [orderId]));
    const oldToken = ticketing.credentialFor(t!);
    await db.asUser(U.customer, (c) => c.query("insert into public.ticket_transfers (ticket_id, from_user, to_email) values ($1, $2, 'vendor@demo.aisleandarena.test')", [t!.id, U.customer]));
    const tr = await db.asService((c) => db.one<{ id: string }>(c, "select id from public.ticket_transfers where ticket_id = $1", [t!.id]));
    const newId = await db.asUser(U.vendor, async (c) => (await db.one<{ id: string }>(c, "select public.accept_ticket_transfer($1) as id", [tr!.id]))!.id);
    expect(newId).not.toBe(t!.id);
    const r = await ticketing.scanToken(U.organiser, eventId, oldToken, null, null);
    expect(r.accepted).toBe(false);
    expect(r.reason).toBe("superseded");
  });

  it("late payment after hold expiry with no stock left → automatic refund", async () => {
    const small = (await db.asService((c) => db.one<{ id: string }>(c, "insert into public.ticket_types (event_id, name, price, currency, capacity) values ($1, 'Tiny', 100000, 'KES', 1) returning id", [eventId])))!.id;
    const o1 = await ticketing.createOrder({ uid: null, eventId, lines: [{ ticket_type_id: small, quantity: 1 }], email: "late@example.test", name: "Late" });
    const late = (o1 as { orderId: string }).orderId;
    const s = await payments.startPayment({ uid: null, target: { ticketOrderId: late }, method: "mpesa", phone: "0712345678", idempotencyKey: "k-late", returnPath: "/" });
    await db.asService((c) => c.query("update public.inventory_holds set expires_at = now() - interval '1 second' where order_id = $1", [late]));
    await db.asService((c) => c.query("update public.ticket_orders set hold_expires_at = now() - interval '1 second' where id = $1", [late]));
    await db.asService((c) => c.query("select public.release_expired_holds()"));
    const o2 = await ticketing.createOrder({ uid: null, eventId, lines: [{ ticket_type_id: small, quantity: 1 }], email: "fast@example.test", name: "Fast" });
    expect(o2.ok).toBe(true);
    await payments.simulateSandbox((s as { reference: string }).reference, "succeeded");
    expect(await payments.confirmIntent({ provider: "sandbox", reference: (s as { reference: string }).reference })).toBe("refund_required");
    const refund = await db.asService((c) => db.one<{ n: number }>(c, "select count(*)::int as n from public.refunds where ticket_order_id = $1", [late]));
    expect(refund!.n).toBe(1);
  });

  let versionId: string;
  it("quotation accepted twice (two devices) → one booking", async () => {
    const enquiry = id("enquiry:wedding-photo");
    const q = await bookings.sendQuotation(U.vendor, enquiry, {
      items: [{ description: "Full-day coverage", quantity: 1, unit_price: 15000000 }, { description: "Short film", quantity: 1, unit_price: 8000000 }],
      discount: 1000000, tax: 0, depositPct: 30, validUntil: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10), policy: "moderate", terms: "Sample terms", notes: "",
    });
    expect(q.ok).toBe(true);
    versionId = (q as { data: string }).data;
    const [a, b] = await Promise.all([bookings.acceptQuotation(U.customer, versionId, "127.0.0.1"), bookings.acceptQuotation(U.customer, versionId, "127.0.0.1")]);
    const ids = [a, b].filter((r) => r.ok).map((r) => (r as { data: string }).data);
    expect(new Set(ids).size).toBe(1);
    const n = await db.asService((c) => db.one<{ n: number }>(c, "select count(*)::int as n from public.bookings where quotation_version_id = $1", [versionId]));
    expect(n!.n).toBe(1);
  });

  it("a vendor cannot accept on the customer's behalf; sent versions are immutable", async () => {
    expect((await bookings.acceptQuotation(U.vendor, versionId, null)).ok).toBe(false);
    await expect(db.asService((c) => c.query("update public.quotation_versions set total = 1 where id = $1", [versionId]))).rejects.toThrow(/append-only/);
  });

  it("deposit via sandbox confirms the booking; completion earns commission; ledger balances", async () => {
    const b = await db.asService((c) => db.one<{ id: string; deposit_amount: number; total: number }>(c, "select id, deposit_amount, total from public.bookings where quotation_version_id = $1", [versionId]));
    const dep = await db.asService((c) => db.one<{ id: string }>(c, "select id from public.payment_schedule_items where booking_id = $1 and position = 0", [b!.id]));
    const s = await payments.startPayment({ uid: U.customer, target: { bookingId: b!.id, scheduleItemId: dep!.id }, method: "mpesa", phone: "0712345678", idempotencyKey: "k-dep", returnPath: "/" });
    expect(s.ok).toBe(true);
    await payments.simulateSandbox((s as { reference: string }).reference, "succeeded");
    await Promise.all([payments.confirmIntent({ intentId: (s as { intentId: string }).intentId }), payments.confirmIntent({ intentId: (s as { intentId: string }).intentId })]);
    const after = await db.asService((c) => db.one<{ status: string; amount_paid: number; payment_state: string }>(c, "select status::text, amount_paid, payment_state::text from public.bookings where id = $1", [b!.id]));
    expect(after).toEqual({ status: "confirmed", amount_paid: b!.deposit_amount, payment_state: "deposit_paid" });
    expect((await bookings.confirmCompletion(U.customer, b!.id)).ok).toBe(false); // vendor has not delivered yet
    expect((await bookings.markDelivered(U.vendor, b!.id)).ok).toBe(true);
    expect((await bookings.confirmCompletion(U.customer, b!.id)).ok).toBe(true);
    const status = await db.asService((c) => db.one<{ status: string }>(c, "select status::text from public.bookings where id = $1", [b!.id]));
    expect(status!.status).toBe("completed");
    const commission = await db.asService((c) => db.one<{ v: number }>(c, "select coalesce(sum(credit), 0)::bigint as v from public.ledger_entries where account = 'platform_revenue:commission'"));
    // The sample vendor is a founding member: the 8% founding promotion rule wins over the 12% global rule.
    expect(commission!.v).toBe(Math.round((b!.total * 800) / 10000));
    for (const row of await finance.trialBalanceTotals()) expect(row.debits).toBe(row.credits);
  });

  it("payout: request, maker-checker approval, ledger posting; cool-off blocks changed details", async () => {
    const lens = id("org:sample-lens-and-light-studio");
    await db.asService((c) => c.query("update public.vendor_profiles set verification_level = 'business' where organisation_id = $1", [lens]));
    const req = await finance.requestPayout(U.vendor, lens, "KES");
    expect(req.ok).toBe(true);
    const payoutId = (req as { data: string }).data;
    expect((await finance.approvePayout(U.vendor, payoutId)).ok).toBe(false); // not staff
    const approved = await finance.approvePayout(U.finance, payoutId);
    expect(approved).toEqual({ ok: true, data: "paid" });
    const payable = await db.asService((c) => db.one<{ v: number }>(c, "select coalesce(sum(credit) - sum(debit), 0)::bigint as v from public.ledger_entries where organisation_id = $1 and account = 'vendor_payable'", [lens]));
    expect(payable!.v).toBe(0);
    // Changing payout details then requesting immediately → blocked by cool-off.
    expect((await finance.setPayoutAccount(U.vendor, lens, { method: "mpesa", name: "New", number: "254711111111" })).ok).toBe(true);
    const blocked = await finance.requestPayout(U.vendor, lens, "KES");
    expect(blocked.ok).toBe(false);
    for (const row of await finance.trialBalanceTotals()) expect(row.debits).toBe(row.credits);
  });

  it("double booking of an exclusive resource is rejected by the database", async () => {
    const lens = id("org:sample-lens-and-light-studio");
    const r = await db.asService((c) => db.one<{ id: string }>(c, "insert into public.resources (organisation_id, name, kind) values ($1, 'Lead photographer', 'staff') returning id", [lens]));
    await db.asService((c) => c.query("insert into public.resource_blocks (resource_id, period, status) values ($1, tstzrange('2027-06-01 08:00+03', '2027-06-01 22:00+03'), 'confirmed')", [r!.id]));
    await expect(db.asService((c) => c.query("insert into public.resource_blocks (resource_id, period, status) values ($1, tstzrange('2027-06-01 18:00+03', '2027-06-02 02:00+03'), 'held')", [r!.id]))).rejects.toThrow(/exclusion|conflicting/);
  });

  it("quantity stock can never be over-reserved under concurrency", async () => {
    const lens = id("org:sample-lens-and-light-studio");
    const item = await db.asService((c) => db.one<{ id: string }>(c, "insert into public.stock_items (organisation_id, name, quantity) values ($1, 'Chairs', 200) returning id", [lens]));
    const tries = await Promise.allSettled(Array.from({ length: 30 }, () => db.asService((c) => c.query("select public.reserve_stock($1, tstzrange('2027-06-01', '2027-06-02'), 10)", [item!.id]))));
    expect(tries.filter((t) => t.status === "fulfilled").length).toBe(20);
  });

  it("ledger, scans and audit logs are append-only", async () => {
    await expect(db.asService((c) => c.query("update public.ledger_entries set debit = debit + 1 where id = (select min(id) from public.ledger_entries)"))).rejects.toThrow(/append-only/);
    await expect(db.asService((c) => c.query("delete from public.ticket_scans"))).rejects.toThrow(/append-only/);
    await expect(db.asService((c) => c.query("delete from public.audit_logs"))).rejects.toThrow(/append-only/);
  });

  it("unbalanced journals are rejected at commit", async () => {
    await expect(db.asService((c) => c.query(`select public.post_journal('test', 'x1', 'bad', '', '[{"account":"rounding","debit":5,"currency":"KES"}]'::jsonb)`))).rejects.toThrow(/unbalanced/);
  });

  it("demo data insert in production → rejected", async () => {
    await expect(db.asService(async (c) => {
      await c.query("select set_config('app.environment', 'production', true)");
      await c.query("insert into public.organisations (slug, name, is_demo) values ('demo-in-prod', 'Demo in prod', true)");
    })).rejects.toThrow(/demo data is not allowed in production/);
  });

  it("RLS: users see only their own records", async () => {
    const otherProjects = await db.asUser(U.vendor, (c) => db.many(c, "select id from public.event_projects"));
    expect(otherProjects.length).toBe(0);
    const anonTickets = await db.asUser(null, (c) => c.query("select id from public.tickets").then(() => "allowed").catch(() => "denied"));
    expect(anonTickets).toBe("denied");
    const customerLedger = await db.asUser(U.customer, (c) => db.many(c, "select id from public.ledger_entries"));
    expect(customerLedger.length).toBe(0);
    const supplyEnquiries = await db.asUser(U.supply, (c) => db.many(c, "select id from public.enquiries where organisation_id = $1", [id("org:sample-lens-and-light-studio")]));
    expect(supplyEnquiries.length).toBe(0);
    const ownOrders = await db.asUser(U.customer, (c) => db.many(c, "select id from public.ticket_orders"));
    expect(ownOrders.length).toBeGreaterThan(0);
    await expect(db.asUser(U.customer, (c) => c.query("update public.bookings set status = 'completed'"))).rejects.toThrow(/permission denied/);
    await expect(db.asUser(U.customer, (c) => c.query("select public.post_journal('a', 'b', 'c', '', '[]'::jsonb)"))).rejects.toThrow(/permission denied/);
  });

  it("organiser builds an event that must pass review before sale", async () => {
    const nss = id("org:sample-nairobi-sound-society");
    const e = await org.createEvent(U.organiser, nss, { slug: "test-new-gig", title: "New Gig (Test)", type: "music", summary: "", description: "", city: "nairobi", country: "KE", venue: "Hall", address: "", timezone: "Africa/Nairobi",
      startsAt: new Date(Date.now() + 864e6).toISOString(), endsAt: new Date(Date.now() + 864e6 + 36e5).toISOString(), currency: "KES", feeModel: "buyer_pays", capacity: 100, refundPolicy: "" });
    expect(e.ok).toBe(true);
    const evId = (e as { data: string }).data;
    expect((await org.setEventStatus(U.organiser, evId, "submit")).ok).toBe(false); // needs a ticket type
    expect((await org.addTicketType(U.organiser, evId, { name: "GA", description: "", price: 100000, currency: "KES", capacity: 100, maxPerOrder: 4, admissions: 1, visibility: "public" })).ok).toBe(true);
    expect((await org.setEventStatus(U.organiser, evId, "submit")).ok).toBe(true);
    const tt = await db.asService((c) => db.one<{ id: string }>(c, "select id from public.ticket_types where event_id = $1", [evId]));
    expect((await ticketing.createOrder({ uid: null, eventId: evId, lines: [{ ticket_type_id: tt!.id, quantity: 1 }], email: "x@example.test", name: "X" })).ok).toBe(false);
    await db.asUser(U.ops, (c) => c.query("select public.review_event($1, true, 'ok')", [evId]));
    expect((await ticketing.createOrder({ uid: null, eventId: evId, lines: [{ ticket_type_id: tt!.id, quantity: 1 }], email: "x@example.test", name: "X" })).ok).toBe(true);
  });

  it("phone sign-in creates one account per number; codes are single-use", async () => {
    const auth = await import("@/lib/server/auth");
    process.env.SESSION_SECRET ??= "test-secret-test-secret-test-secret-00";
    const r = await auth.requestSignInCode({ phone: "+254700000111" });
    expect(r.ok && r.devCode).toBeTruthy();
    const code = (r as { devCode: string }).devCode;
    expect((await auth.verifySignInCode({ phone: "+254700000111" }, "000000")).ok).toBe(false);
    const v = await auth.verifySignInCode({ phone: "+254700000111" }, code);
    expect(v.ok).toBe(true);
    expect((await auth.verifySignInCode({ phone: "+254700000111" }, code)).ok).toBe(false);
    const r2 = await auth.requestSignInCode({ phone: "+254700000111" });
    const v2 = await auth.verifySignInCode({ phone: "+254700000111" }, (r2 as { devCode: string }).devCode);
    expect(v2.ok && v.ok && v2.uid === v.uid).toBe(true);
    const viewer = await auth.loadViewer((v as { uid: string }).uid);
    expect(viewer?.phone).toBe("+254700000111");
  });

  it("two-step verification: enrol, confirm, block replays, recovery codes work once", async () => {
    process.env.SESSION_SECRET ??= "test-secret-test-secret-test-secret-00";
    const mfa = await import("@/lib/server/mfa");
    const totp = await import("@/modules/auth/totp");
    const { secret } = await mfa.startEnrolment(U.ops, "ops@test");
    expect((await mfa.mfaStatus(U.ops)).enrolled).toBe(false);
    expect((await mfa.confirmEnrolment(U.ops, "123456")).ok).toBe(false);
    const step = totp.stepAt(Date.now());
    const c1 = totp.hotp(totp.base32Decode(secret), step);
    const conf = await mfa.confirmEnrolment(U.ops, c1);
    expect(conf.ok).toBe(true);
    expect((await mfa.mfaStatus(U.ops)).enrolled).toBe(true);
    expect(await mfa.verifyMfa(U.ops, c1)).toBe(false); // same code replayed
    const recovery = (conf as { recovery: string[] }).recovery;
    expect(await mfa.verifyMfa(U.ops, recovery[0]!)).toBe(true);
    expect(await mfa.verifyMfa(U.ops, recovery[0]!)).toBe(false);
    const tok = mfa.signMfa(U.ops);
    expect(mfa.mfaCookieValid(U.ops, tok)).toBe(true);
    expect(mfa.mfaCookieValid(U.customer, tok)).toBe(false);
    await mfa.disableMfa(U.ops);
    expect((await mfa.mfaStatus(U.ops)).enrolled).toBe(false);
  });

  it("plans: paying upgrades entitlements, posts revenue once, renewal extends", async () => {
    const bill = await import("@/lib/server/billing");
    const lens = id("org:sample-lens-and-light-studio");
    const ent = async () => Number((await db.asService((c) => db.one<{ v: string }>(c, "select public.entitlement($1, 'max_listings') #>> '{}' as v", [lens])))!.v);
    expect(await ent()).toBe(2);
    expect((await bill.createPlanInvoice(U.customer, lens, "vendor_pro")).ok).toBe(false); // not a member
    expect((await bill.createPlanInvoice(U.vendor, lens, "organiser_pro")).ok).toBe(false); // wrong audience
    const inv = await bill.createPlanInvoice(U.vendor, lens, "vendor_pro");
    expect(inv.ok).toBe(true);
    const st = await payments.startPayment({ uid: U.vendor, target: { subscriptionInvoiceId: (inv as { data: string }).data }, method: "mpesa", phone: "0712345678", idempotencyKey: "k-plan-1", returnPath: "/" });
    expect(st.ok).toBe(true);
    await payments.simulateSandbox((st as { reference: string }).reference, "succeeded");
    expect(await payments.confirmIntent({ intentId: (st as { intentId: string }).intentId })).toBe("succeeded");
    expect(await payments.confirmIntent({ intentId: (st as { intentId: string }).intentId })).toBe("already_processed");
    expect(await ent()).toBe(15);
    const rev = await db.asService((c) => db.one<{ n: string }>(c, "select coalesce(sum(credit - debit), 0)::text as n from public.ledger_entries where account in ('platform_revenue:subscriptions', 'vat_payable') and journal_id in (select id from public.ledger_journals where source_type = 'subscription_invoice')"));
    expect(Number(rev!.n)).toBe(250000);
    const b1 = await bill.orgBilling(lens);
    const end1 = b1.sub!.current_period_end!.getTime();
    const inv2 = await bill.createPlanInvoice(U.vendor, lens, "vendor_pro");
    const st2 = await payments.startPayment({ uid: U.vendor, target: { subscriptionInvoiceId: (inv2 as { data: string }).data }, method: "mpesa", phone: "0712345678", idempotencyKey: "k-plan-2", returnPath: "/" });
    await payments.simulateSandbox((st2 as { reference: string }).reference, "succeeded");
    await payments.confirmIntent({ intentId: (st2 as { intentId: string }).intentId });
    const b2 = await bill.orgBilling(lens);
    expect(b2.sub!.current_period_end!.getTime() - end1).toBe(30 * 864e5);
    expect(b2.promotionDiscountPct).toBe(20);
    await db.asService((c) => c.query("update public.subscriptions set current_period_end = now() - interval '1 minute' where organisation_id = $1", [lens]));
    await db.asService((c) => c.query("select public.sweep_billing()"));
    expect(await ent()).toBe(2);
  });

  it("sponsored placements: capacity is enforced and only paid ones go live", async () => {
    const bill = await import("@/lib/server/billing");
    const lens = id("org:sample-lens-and-light-studio");
    const listing = id("listing:sample-lens-and-light-studio");
    await db.asService((c) => c.query("update public.listings set status = 'live' where id = $1", [listing]));
    await db.asService((c) => c.query("update public.promotion_prices set max_concurrent = 1 where placement = 'category_top' and currency = 'KES'"));
    const today = new Date().toISOString().slice(0, 10);
    expect((await bill.bookPromotion(U.vendor, lens, { listingId: listing, placement: "events_featured", startsOn: today, weeks: 1 })).ok).toBe(false);
    const a = await bill.bookPromotion(U.vendor, lens, { listingId: listing, placement: "category_top", startsOn: today, weeks: 2 });
    expect(a.ok).toBe(true);
    const full = await bill.bookPromotion(U.vendor, lens, { listingId: listing, placement: "category_top", startsOn: today, weeks: 1 });
    expect(full.ok).toBe(false);
    expect((full as { message: string }).message).toMatch(/slots/);
    expect((await bill.activeSponsored()).category.size).toBe(0); // unpaid → not shown
    const order = await db.asService((c) => db.one<{ amount: string }>(c, "select amount::text from public.promotion_orders where id = $1", [(a as { data: string }).data]));
    expect(Number(order!.amount)).toBe(300000); // 2 weeks × 1,500.00, no plan discount any more
    const st = await payments.startPayment({ uid: U.vendor, target: { promotionOrderId: (a as { data: string }).data }, method: "mpesa", phone: "0712345678", idempotencyKey: "k-promo-1", returnPath: "/" });
    await payments.simulateSandbox((st as { reference: string }).reference, "succeeded");
    expect(await payments.confirmIntent({ intentId: (st as { intentId: string }).intentId })).toBe("succeeded");
    const live = await bill.activeSponsored();
    expect([...live.category.values()].some((s) => s.has("sample-lens-and-light-studio"))).toBe(true);
    await db.asService((c) => c.query("update public.promotion_prices set max_concurrent = 3 where placement = 'category_top'"));
  });

  it("server-only functions can't be called by anonymous or signed-in users (REST API exposure)", async () => {
    for (const uid of [null, U.customer]) {
      await expect(db.asUser(uid, (c) => c.query("select public.fulfil_ticket_order('00000000-0000-0000-0000-000000000000')"))).rejects.toThrow(/permission denied/);
      await expect(db.asUser(uid, (c) => c.query("select public.release_expired_holds()"))).rejects.toThrow(/permission denied/);
      await expect(db.asUser(uid, (c) => c.query("select public.create_ticket_order(gen_random_uuid(), '[]'::jsonb, 'a@b.c', 'x', null, 0, null)"))).rejects.toThrow(/permission denied/);
    }
    expect((await db.asUser(null, (c) => db.one<{ v: boolean }>(c, "select public.is_platform_staff() as v")))!.v).toBe(false);
  });

  it("a vendor turns on ticket sales in its own account; only owners/admins can; commission is reported", async () => {
    const vendorOrg = id("org:sample-lens-and-light-studio");
    await expect(db.asUser(U.customer, (c) => c.query("select public.enable_ticket_sales($1)", [vendorOrg]))).rejects.toThrow(/owners and admins/);
    await expect(db.asUser(null, (c) => c.query("select public.enable_ticket_sales($1)", [vendorOrg]))).rejects.toThrow(/permission denied/);
    expect((await org.enableTicketSales(U.vendor, vendorOrg)).ok).toBe(true);
    expect((await org.enableTicketSales(U.vendor, vendorOrg)).ok).toBe(true); // idempotent
    const ctx = await org.orgForMember(U.vendor, "sample-lens-and-light-studio");
    expect(ctx!.capabilities).toEqual(expect.arrayContaining(["vendor", "organiser"]));
    // Sales report for the organiser of the shared test event agrees with the ledger.
    const rows = await org.ticketSalesByEvent(U.organiser, id("org:sample-nairobi-sound-society"));
    const ev = rows.find((r) => r.id === eventId)!;
    expect(ev.orders).toBeGreaterThan(0);
    const ledger = await db.asService((c) => db.one<{ fees: string; payable: string }>(c, `select
        coalesce(sum(e.credit) filter (where e.account = 'platform_revenue:ticket_fees'), 0) + coalesce(sum(e.credit) filter (where e.account = 'vat_payable'), 0) as fees,
        coalesce(sum(e.credit) filter (where e.account = 'organiser_payable'), 0) as payable
      from public.ledger_entries e join public.ledger_journals j on j.id = e.journal_id join public.ticket_orders o on o.id::text = j.source_id
      where j.source_type = 'ticket_order' and j.posting_kind = 'sale' and o.event_id = $1 and o.status in ('fulfilled', 'partially_refunded')`, [eventId]));
    expect(ev.commission).toBe(Number(ledger!.fees));
    expect(ev.sellerGets).toBe(Number(ledger!.payable));
  });

  it("post-event photos: only once the event has started, kept apart from promo photos, shown publicly", async () => {
    const sharp = (await import("sharp")).default;
    const png = await sharp({ create: { width: 40, height: 30, channels: 3, background: "#f6b72f" } }).png().toBuffer();
    const file = () => new File([new Uint8Array(png)], "p.png", { type: "image/png" });
    const orgId = id("org:sample-nairobi-sound-society");
    // The shared test event starts in 10 days: recap uploads are refused.
    const early = await org.addPhoto(U.organiser, orgId, { eventId }, file(), "Crowd at the front", "recap");
    expect(early.ok).toBe(false);
    if (!early.ok) expect(early.message).toMatch(/once the event has started/);
    // A past event accepts them.
    const past = (await db.asService((c) => db.one<{ id: string }>(c, `insert into public.public_events (organisation_id, slug, title, type, city, country_code, venue_name, timezone, starts_at, ends_at, currency, capacity, status, is_demo)
      values ($1, 'test-recap-night', 'Recap Night (Test)', 'music', 'nairobi', 'KE', 'Test Hall', 'Africa/Nairobi', now() - interval '2 days', now() - interval '2 days' + interval '4 hours', 'KES', 100, 'ended', true) returning id`, [orgId])))!.id;
    expect((await org.addPhoto(U.organiser, orgId, { eventId: past }, file(), "Band on stage", "recap")).ok).toBe(true);
    expect((await org.addPhoto(U.organiser, orgId, { eventId: past }, file(), "Poster", "promo")).ok).toBe(true);
    expect((await org.addPhoto(U.customer, orgId, { eventId: past }, file(), "Not mine", "recap")).ok).toBe(false);
    expect((await org.photosFor(U.organiser, { eventId: past }, "recap")).map((p) => p.alt)).toEqual(["Band on stage"]);
    expect((await org.photosFor(U.organiser, { eventId: past })).map((p) => p.alt)).toEqual(["Poster"]);
    const anon = await db.asUser(null, (c) => db.many<{ alt: string }>(c, "select alt from public.media_assets where event_id = $1 and gallery = 'recap'", [past]));
    expect(anon.map((r) => r.alt)).toEqual(["Band on stage"]);
  });

  it("staff sign-in codes are never shown on screen; customers' are when no email provider is set", async () => {
    const auth = await import("@/lib/server/auth");
    const prev = process.env.ALLOW_STAFF_SCREEN_CODES; delete process.env.ALLOW_STAFF_SCREEN_CODES;
    try {
      const staff = await auth.requestSignInCode("ops@demo.aisleandarena.test");
      expect(staff.ok && staff.devCode).toBeFalsy();
      const cust = await auth.requestSignInCode("customer@demo.aisleandarena.test");
      expect(cust.ok && cust.devCode).toMatch(/^\d{6}$/);
    } finally { if (prev !== undefined) process.env.ALLOW_STAFF_SCREEN_CODES = prev; }
  });

  it("staff directory lists every account, organisation, booking and ticket order", async () => {
    const d = await import("@/lib/server/admin-directory");
    const accounts = await d.listAccounts();
    expect(accounts.map((a) => a.email)).toEqual(expect.arrayContaining(["customer@demo.aisleandarena.test", "vendor@demo.aisleandarena.test", "organiser@demo.aisleandarena.test"]));
    expect((await d.listAccounts("customer@demo"))).toHaveLength(1);
    const orgs = await d.listOrganisations(undefined, "organiser");
    expect(orgs.every((o) => o.capabilities.includes("organiser"))).toBe(true);
    const bookings = await d.listBookings();
    expect(bookings.length).toBeGreaterThan(0);
    expect((await d.listBookings(undefined, { customerId: U.customer })).every((b) => b.customer_id === U.customer)).toBe(true);
    const orders = await d.listTicketOrders("Last Fifty");
    expect(orders.length).toBeGreaterThan(0);
    const acc = await d.getAccount(U.vendor);
    expect((await d.accountMemberships(acc!.id)).map((m) => m.slug)).toContain("sample-lens-and-light-studio");
    expect(await d.getAccount("not-a-uuid")).toBeNull();
  });

  it("saved favourites are private to each account", async () => {
    const saved = await import("@/lib/server/saved");
    expect(await saved.toggleSaved(U.customer, "vendor", "sample-lens-and-light-studio")).toBe(true);
    expect(await saved.isSaved(U.customer, "vendor", "sample-lens-and-light-studio")).toBe(true);
    expect(await saved.isSaved(U.vendor, "vendor", "sample-lens-and-light-studio")).toBe(false);
    // Another account cannot read or delete it, even by asking directly.
    const peek = await db.asUser(U.vendor, (c) => c.query("select * from public.saved_items where user_id = $1", [U.customer]));
    expect(peek.rowCount).toBe(0);
    await expect(db.asUser(U.vendor, (c) => c.query("insert into public.saved_items (user_id, kind, slug) values ($1, 'event', 'x')", [U.customer]))).rejects.toThrow(/row-level security/);
    expect(await saved.isSaved(U.customer, "vendor", "bad slug!")).toBe(false);
    expect(await saved.toggleSaved(U.customer, "vendor", "sample-lens-and-light-studio")).toBe(false);
    expect(await saved.listSaved(U.customer)).toEqual([]);
  });

  it("public reviews show only published ones, with a first name and the business reply", async () => {
    const cat = await import("@/lib/server/catalogue");
    const row = await db.asService(async (c) => (await db.one<{ order_id: string; org_id: string; slug: string }>(c,
      "select o.id as order_id, org.id as org_id, org.slug from public.ticket_orders o join public.public_events e on e.id = o.event_id join public.organisations org on org.id = e.organisation_id order by o.created_at limit 1"))!);
    expect(row).toBeTruthy();
    await db.asService(async (c) => {
      const r = await db.one<{ id: string }>(c, "insert into public.reviews (author_id, organisation_id, ticket_order_id, rating, title, body) values ($1, $2, $3, 5, 'Lovely', 'Captured every moment of our day.') returning id", [U.customer, row.org_id, row.order_id]);
      await c.query("insert into public.review_replies (review_id, author_id, body) values ($1, $2, 'Thank you!')", [r!.id, U.organiser]);
    });
    try {
      const reviews = await cat.loadVendorReviews(row.slug);
      const mine = reviews.find((r) => r.body.startsWith("Captured"));
      expect(mine).toMatchObject({ rating: 5, kind: "ticket", reply: "Thank you!" });
      expect(mine!.author).not.toContain("@");
      await db.asService((c) => c.query("update public.reviews set status = 'hidden' where ticket_order_id = $1 and author_id = $2", [row.order_id, U.customer]));
      expect((await cat.loadVendorReviews(row.slug)).some((r) => r.body.startsWith("Captured"))).toBe(false);
    } finally {
      await db.asService((c) => c.query("delete from public.reviews where ticket_order_id = $1 and author_id = $2", [row.order_id, U.customer]));
    }
  });

  it("complimentary tickets: team only, free, named, within capacity, and kept out of sales figures", async () => {
    const orgId = id("org:sample-nairobi-sound-society");
    const ev = (await db.asService((c) => db.one<{ id: string }>(c, `insert into public.public_events (organisation_id, slug, title, type, city, country_code, venue_name, timezone, starts_at, ends_at, currency, capacity, status, is_demo)
      values ($1, 'test-comps', 'Comps (Test)', 'music', 'nairobi', 'KE', 'Test Hall', 'Africa/Nairobi', now() + interval '5 days', now() + interval '5 days 3 hours', 'KES', 3, 'published', true) returning id`, [orgId])))!.id;
    const vip = (await db.asService((c) => db.one<{ id: string }>(c, "insert into public.ticket_types (event_id, name, price, currency, capacity, visibility, sales_end) values ($1, 'VIP', 900000, 'KES', 10, 'hidden', now() - interval '1 day') returning id", [ev])))!.id;
    // A customer cannot issue them.
    const denied = await org.issueComplimentary(U.customer, vip, { name: "Gate Crasher", email: "crash@example.test", quantity: 1 });
    expect(denied.ok).toBe(false);
    // The organiser can, from a hidden tier whose sales have closed.
    const ok = await org.issueComplimentary(U.organiser, vip, { name: "Press Guest", email: "customer@demo.aisleandarena.test", quantity: 2 });
    expect(ok.ok).toBe(true);
    const o = await db.asService((c) => db.one<{ total: number; fee_total: number; source: string; status: string; buyer_id: string | null; issued_by: string }>(c,
      "select total::int, fee_total::int, source, status::text, buyer_id, issued_by from public.ticket_orders where event_id = $1", [ev]));
    expect(o).toMatchObject({ total: 0, fee_total: 0, source: "complimentary", status: "fulfilled", buyer_id: U.customer, issued_by: U.organiser });
    const names = await db.asService((c) => db.many<{ holder_name: string }>(c, "select holder_name from public.tickets where event_id = $1", [ev]));
    expect(names.map((n) => n.holder_name)).toEqual(["Press Guest", "Press Guest"]);
    // Venue capacity (3) still applies: 2 issued, 2 more must fail.
    expect((await org.issueComplimentary(U.organiser, vip, { name: "One More", email: "more@example.test", quantity: 2 })).ok).toBe(false);
    expect((await org.issueComplimentary(U.organiser, vip, { name: "X", email: "bad", quantity: 1 })).ok).toBe(false);
    const d = await org.eventForOrganiser(U.organiser, ev);
    expect(d!.sales.orders).toBe(0);
    expect(d!.orders.filter((x) => x.source === "complimentary")).toHaveLength(1);
  });

  it("attendee names go on each ticket in order; blanks fall back to the buyer", async () => {
    expect(ticketing.cleanAttendeeNames(["  Amina ", "", "Otieno\u0007", "", ""])).toEqual(["Amina", "", "Otieno"]);
    await db.asService((c) => c.query("update public.ticket_types set sales_end = null, sales_start = null where id = $1", [typeId]));
    const r = await ticketing.createOrder({ uid: null, eventId, lines: [{ ticket_type_id: typeId, quantity: 3 }], email: "group@example.test", name: "Group Lead", attendees: ["Amina", "", "Otieno"] });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    await db.asService((c) => c.query("select public.fulfil_ticket_order($1)", [r.orderId]));
    const t = await db.asService((c) => db.many<{ holder_name: string }>(c, "select holder_name from public.tickets where order_id = $1 order by admission_index", [r.orderId]));
    expect(t.map((x) => x.holder_name)).toEqual(["Amina", "Group Lead", "Otieno"]);
  });

  it("sales windows: a tier can't be bought before it opens or after it closes", async () => {
    const early = (await db.asService((c) => db.one<{ id: string }>(c, "insert into public.ticket_types (event_id, name, price, currency, capacity, sales_start) values ($1, 'Later', 100000, 'KES', 10, now() + interval '1 day') returning id", [eventId])))!.id;
    const late = (await db.asService((c) => db.one<{ id: string }>(c, "insert into public.ticket_types (event_id, name, price, currency, capacity, sales_end) values ($1, 'Early bird', 100000, 'KES', 10, now() - interval '1 minute') returning id", [eventId])))!.id;
    for (const tt of [early, late]) {
      const r = await ticketing.createOrder({ uid: null, eventId, lines: [{ ticket_type_id: tt, quantity: 1 }], email: "w@example.test", name: "Window" });
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.message).toMatch(/not on sale/);
    }
    const moved = await org.setTicketSalesWindow(U.organiser, early, eventId, null, null);
    expect(moved.ok).toBe(true);
    expect((await ticketing.createOrder({ uid: null, eventId, lines: [{ ticket_type_id: early, quantity: 1 }], email: "w@example.test", name: "Window" })).ok).toBe(true);
    expect((await org.setTicketSalesWindow(U.customer, late, eventId, null, null)).ok).toBe(false);
  });

  it("gate staff can search ticket holders by name or email (extension functions stay callable)", async () => {
    const r = await ticketing.lookupTickets(U.organiser, eventId, "example.test");
    expect(Array.isArray(r)).toBe(true);
    await expect(ticketing.lookupTickets(U.organiser, eventId, "Buyer")).resolves.toBeDefined();
  });

  it("availability calendar: team edits, customers can't, public sees dates only", async () => {
    const av = await import("@/lib/server/availability");
    const venue = id("org:sample-karen-garden-estate");
    const day = new Date(Date.now() + 200 * 86400000).toISOString().slice(0, 10);
    // supply@ owns the sample venues; the customer and an unrelated vendor are refused.
    expect((await av.setDays(U.customer, venue, [day], "blocked", "x")).ok).toBe(false);
    expect((await av.setDays(U.vendor, venue, [day], "blocked", "x")).ok).toBe(false);
    expect((await av.setDays(U.supply, venue, [day], "tentative", "Private note")).ok).toBe(true);
    const own = await av.orgCalendar(U.supply, venue, day, day);
    expect(own[day]).toMatchObject({ state: "tentative", note: "Private note" });
    // Customers cannot read the business's notes directly.
    const peek = await db.asUser(U.customer, (c) => db.many(c, "select note from public.availability_blocks where organisation_id = $1", [venue]));
    expect(peek).toHaveLength(0);
    // The public function returns only a date and a state.
    const pub = await db.asUser(null, (c) => db.many<Record<string, unknown>>(c, "select * from public.public_busy_days('sample-karen-garden-estate', $1::date, $1::date)", [day]));
    expect(pub).toEqual([{ day: expect.anything(), state: "tentative" }]);
    expect((await av.setDays(U.supply, venue, [day], "available", "")).ok).toBe(true);
    expect((await av.orgCalendar(U.supply, venue, day, day))[day]).toBeUndefined();
    // Confirmed bookings count as booked on the public calendar.
    // (Temporarily set an existing booking back to confirmed, bypassing the status-transition trigger, then roll back.)
    const state = await db.asService(async (c) => {
      await c.query("savepoint cal");
      await c.query("set local session_replication_role = replica");
      try {
        const bk = await db.one<{ id: string; service_date: string; slug: string }>(c,
          "select b.id, b.service_date::text, o.slug from public.bookings b join public.organisations o on o.id = b.organisation_id where b.service_date >= current_date limit 1");
        expect(bk).toBeTruthy();
        await c.query("update public.bookings set status = 'confirmed' where id = $1", [bk!.id]);
        return (await db.one<{ state: string }>(c, "select state from public.public_busy_days($1, $2::date, $2::date)", [bk!.slug, bk!.service_date]))?.state;
      } finally { await c.query("rollback to savepoint cal"); }
    });
    expect(state).toBe("booked");
  });

  it("analytics figures agree with the ledger and the orders", async () => {
    const an = await import("@/lib/server/analytics");
    const all = await an.platformAnalytics("all", true);
    const q = (sql: string, params: unknown[] = []) => db.asService((c) => db.one<{ n: string }>(c, sql, params)).then((r) => Number(r?.n ?? 0));
    expect(all.money.ticketFees).toBe(await q("select coalesce(sum(credit - debit), 0) as n from public.ledger_entries where account = 'platform_revenue:ticket_fees' and currency = 'KES'"));
    expect(all.money.commission).toBe(await q("select coalesce(sum(credit - debit), 0) as n from public.ledger_entries where account = 'platform_revenue:commission' and currency = 'KES'"));
    expect(all.money.ticketSales).toBe(await q("select coalesce(sum(total), 0) as n from public.ticket_orders where currency = 'KES' and status in ('paid','fulfilled','partially_refunded') and total > 0"));
    expect(all.money.ticketSales).toBeGreaterThan(0);
    expect(all.monthly).toHaveLength(12);
    expect(all.monthly.reduce((n, m) => n + m.ticketSales, 0)).toBeLessThanOrEqual(all.money.ticketSales);
    // Without samples, nothing from sample organisations or sample customers is counted.
    const real = await an.platformAnalytics("all", false);
    expect(real.marketplace.providers).toBeLessThanOrEqual(all.marketplace.providers);
    expect(real.money.ticketSales).toBe(await q("select coalesce(sum(total), 0) as n from public.ticket_orders where currency = 'KES' and status in ('paid','fulfilled','partially_refunded') and total > 0 and not is_demo"));
    // Per-event daily sales add up to the tickets issued for that event's paid sale orders.
    const days = await an.eventSalesByDay(eventId);
    expect(days.reduce((n, d) => n + d.tickets, 0)).toBe(await q(
      "select count(*) as n from public.tickets t join public.ticket_orders o on o.id = t.order_id where o.event_id = $1 and o.source = 'sale' and o.paid_at is not null and o.status in ('paid','fulfilled','partially_refunded')", [eventId]));
  });

  it("reminders: the day before an event, once only, never for sample data, and they respect preferences", async () => {
    const rem = await import("@/lib/server/reminders");
    delete process.env.RESEND_API_KEY; // never send real email from tests
    const orgId = id("org:sample-nairobi-sound-society");
    const ev = (await db.asService((c) => db.one<{ id: string; starts_at: string }>(c, `insert into public.public_events (organisation_id, slug, title, type, city, country_code, venue_name, timezone, starts_at, ends_at, currency, capacity, status, is_demo)
      values ($1, 'test-reminders', 'Reminder Night (Test)', 'music', 'nairobi', 'KE', 'Test Hall', 'Africa/Nairobi', now() + interval '3 days', now() + interval '3 days 3 hours', 'KES', 100, 'published', false) returning id, starts_at`, [orgId])))!;
    const tt = (await db.asService((c) => db.one<{ id: string }>(c, "insert into public.ticket_types (event_id, name, price, currency, capacity) values ($1, 'Regular', 100000, 'KES', 50) returning id", [ev.id])))!.id;
    const buy = async (uid: string | null, email: string) => {
      const r = await ticketing.createOrder({ uid, eventId: ev.id, lines: [{ ticket_type_id: tt, quantity: 2 }], email, name: "Amina Wanjiru" });
      expect(r.ok).toBe(true);
      await db.asService((c) => c.query("select public.fulfil_ticket_order($1)", [(r as { orderId: string }).orderId]));
    };
    await buy(null, "reminder-test@aislearena.co.ke");
    await buy(U.customer, "optout-test@aislearena.co.ke");
    await rem.savePrefs(U.customer, { ...rem.DEFAULT_PREFS, event_reminders: false });
    expect((await rem.getPrefs(U.customer)).event_reminders).toBe(false);

    const dayBefore = new Date(new Date(ev.starts_at).getTime() - 24 * 3600 * 1000);
    const twoDaysBefore = new Date(new Date(ev.starts_at).getTime() - 48 * 3600 * 1000);
    expect((await rem.runReminders(twoDaysBefore)).eventReminders).toBe(0); // too early
    const first = await rem.runReminders(dayBefore);
    expect(first.eventReminders).toBe(1);
    const sentTo = await db.asService((c) => db.many<{ to_address: string }>(c, "select to_address from public.notifications where template_key = 'event_reminder.email' and subject like '%Reminder Night%'"));
    expect(sentTo.map((x) => x.to_address)).toEqual(["reminder-test@aislearena.co.ke"]); // opted-out buyer skipped; demo events never included
    expect((await rem.runReminders(dayBefore)).eventReminders).toBe(0); // never twice

    // Turning reminders back on is saved; marketing consent changes are recorded.
    await rem.savePrefs(U.customer, { ...rem.DEFAULT_PREFS, marketing_email: true });
    expect((await rem.getPrefs(U.customer)).marketing_email).toBe(true);
    expect(Number((await db.asService((c) => db.one<{ n: string }>(c, "select count(*) as n from public.consents where user_id = $1 and purpose = 'marketing_email' and granted", [U.customer])))!.n)).toBe(1);
    await rem.savePrefs(U.customer, rem.DEFAULT_PREFS);
    await db.asService((c) => c.query("update public.public_events set is_demo = true where id = $1", [ev.id]));
  });
  it("ticket design: the event team can brand tickets, others can't, and bad colours are refused", async () => {
    const d = { bg: "#111111", accent: "#d4af37", message: "Dress code: all white", showCover: false, qrText: "sauti!" };
    expect((await org.saveTicketDesign(U.customer, eventId, d)).ok).toBe(false);
    expect((await org.saveTicketDesign(U.organiser, eventId, { ...d, bg: "red" })).ok).toBe(false);
    expect((await org.saveTicketDesign(U.organiser, eventId, { ...d, message: "x".repeat(141) })).ok).toBe(false);
    expect((await org.saveTicketDesign(U.organiser, eventId, d)).ok).toBe(true);
    const e = await org.eventForOrganiser(U.organiser, eventId);
    expect([e!.event.ticket_bg, e!.event.ticket_accent, e!.event.ticket_message, e!.event.ticket_show_cover, e!.event.ticket_qr_text]).toEqual(["#111111", "#d4af37", "Dress code: all white", false, "SAUTI"]);
    // The database refuses centre text the form would never send.
    await expect(db.asService((c) => c.query("update public.public_events set ticket_qr_text = $2 where id = $1", [eventId, "<script>"]))).rejects.toThrow();
    // Holders see the design on tickets already sold.
    const held = (await ticketing.myTickets(U.customer)).filter((t) => t.event_id === eventId);
    for (const t of held) expect([t.ticket_bg, t.ticket_message, t.ticket_qr_text]).toEqual(["#111111", "Dress code: all white", "SAUTI"]);
    // One logo per event, kept out of the public gallery.
    const orgId = id("org:sample-nairobi-sound-society");
    const logo = (n: number) => db.asService((c) => c.query("insert into public.media_assets (organisation_id, event_id, storage_path, alt, gallery) values ($1, $2, $3, 'logo', 'ticket_logo')", [orgId, eventId, `test/logo-${n}`]));
    await logo(1);
    await expect(logo(2)).rejects.toThrow();
    await db.asService((c) => c.query("delete from public.media_assets where event_id = $1 and gallery = 'ticket_logo'", [eventId]));
    await org.saveTicketDesign(U.organiser, eventId, { bg: null, accent: null, message: "", showCover: true, qrText: "" });
  });

  it("email automations: consent first, each email once, unsubscribe works, never sample data", async () => {
    const mk = await import("@/lib/server/marketing");
    delete process.env.RESEND_API_KEY; // never send real email from tests
    const sent = (key: string, to?: string) => db.asService(async (c) => Number((await db.one<{ n: string }>(c,
      `select count(*) as n from public.notifications where template_key = $1 ${to ? "and to_address = $2" : ""}`, to ? [key, to] : [key]))!.n));
    const now = new Date();
    const later = (days: number) => new Date(now.getTime() + days * 86400e3);

    // Welcome series: email 1 on sign-up, 2 after two days, 3 after six; each once.
    const token = await mk.subscribe({ email: "News-Test@aislearena.co.ke", source: "newsletter" });
    expect(token).toBeTruthy();
    await mk.sendWelcome("news-test@aislearena.co.ke", token!);
    await mk.sendWelcome("news-test@aislearena.co.ke", token!);
    expect(await sent("welcome_1.email", "news-test@aislearena.co.ke")).toBe(1);
    expect(await mk.subscribe({ email: "news-test@aislearena.co.ke", source: "checkout" })).toBeNull(); // already on the list
    await mk.runAutomations(now);
    expect(await sent("welcome_2.email", "news-test@aislearena.co.ke")).toBe(0);
    await mk.runAutomations(later(3));
    await mk.runAutomations(later(3));
    expect(await sent("welcome_2.email", "news-test@aislearena.co.ke")).toBe(1);
    await mk.runAutomations(later(7));
    expect(await sent("welcome_3.email", "news-test@aislearena.co.ke")).toBe(1);
    expect(await sent("welcome_1.email", "news-test@aislearena.co.ke")).toBe(1);

    // Unsubscribing stops the series and is recorded; a bad token does nothing.
    const t2 = (await mk.subscribe({ email: "leaver@aislearena.co.ke", source: "newsletter" }))!;
    expect(await mk.unsubscribeByToken("00000000-0000-0000-0000-000000000000")).toBeNull();
    expect(await mk.unsubscribeByToken(t2)).toBe("leaver@aislearena.co.ke");
    await mk.runAutomations(later(3));
    expect(await sent("welcome_2.email", "leaver@aislearena.co.ke")).toBe(0);
    expect(Number((await db.asService((c) => db.one<{ n: string }>(c, "select count(*) as n from public.consents where email = 'leaver@aislearena.co.ke' and not granted")))!.n)).toBe(1);
    // Sample contacts never get anything.
    await mk.subscribe({ email: "sample-news@aislearena.co.ke", source: "newsletter", isDemo: true });
    await mk.runAutomations(later(3));
    expect(await sent("welcome_2.email", "sample-news@aislearena.co.ke")).toBe(0);

    // Unfinished checkout: one email per buyer per event, not if they later paid, never for sample events.
    const orgId = id("org:sample-nairobi-sound-society");
    const ev = (await db.asService((c) => db.one<{ id: string }>(c, `insert into public.public_events (organisation_id, slug, title, type, city, country_code, venue_name, timezone, starts_at, ends_at, currency, capacity, status, is_demo)
      values ($1, 'test-automations', 'Automation Night (Test)', 'music', 'nairobi', 'KE', 'Test Hall', 'Africa/Nairobi', now() + interval '20 days', now() + interval '20 days 3 hours', 'KES', 100, 'published', false) returning id`, [orgId])))!.id;
    const tt = (await db.asService((c) => db.one<{ id: string }>(c, "insert into public.ticket_types (event_id, name, price, currency, capacity) values ($1, 'Regular', 100000, 'KES', 50) returning id", [ev])))!.id;
    const order = async (email: string) => {
      const r = await ticketing.createOrder({ uid: null, eventId: ev, lines: [{ ticket_type_id: tt, quantity: 1 }], email, name: "Wanjiku Otieno" });
      expect(r.ok).toBe(true);
      return (r as { orderId: string }).orderId;
    };
    const lapse = (oid: string) => db.asService((c) => c.query("update public.ticket_orders set status = 'expired', created_at = now() - interval '3 hours' where id = $1", [oid]));
    await lapse(await order("lapsed@aislearena.co.ke"));
    await lapse(await order("lapsed@aislearena.co.ke"));
    await lapse(await order("came-back@aislearena.co.ke"));
    const paid = await order("came-back@aislearena.co.ke");
    await db.asService((c) => c.query("select public.fulfil_ticket_order($1)", [paid]));
    await mk.runAutomations(now);
    await mk.runAutomations(now);
    expect(await sent("checkout_abandoned.email", "lapsed@aislearena.co.ke")).toBe(1);
    expect(await sent("checkout_abandoned.email", "came-back@aislearena.co.ke")).toBe(0);

    // Win-back: quiet for 90 days and there's something on (the event above). Once.
    const t3 = (await mk.subscribe({ email: "quiet@aislearena.co.ke", source: "newsletter" }))!;
    await db.asService((c) => c.query("update public.marketing_contacts set subscribed_at = now() - interval '100 days' where token = $1", [t3]));
    await mk.runAutomations(now);
    await mk.runAutomations(now);
    expect(await sent("winback.email", "quiet@aislearena.co.ke")).toBe(1);

    // Onboarding and an unanswered enquiry, for a new (non-sample) business whose owner has a real address.
    const before = (await db.asService((c) => db.one<{ email: string }>(c, "select email from public.profiles where id = $1", [U.vendor])))!.email;
    await db.asService((c) => c.query("update public.profiles set email = 'owner-test@aislearena.co.ke' where id = $1", [U.vendor]));
    const newOrg = (await db.asService((c) => db.one<{ id: string }>(c, "insert into public.organisations (slug, name, created_at, created_by) values ('test-new-biz', 'New Biz (Test)', now() - interval '2 days', $1) returning id", [U.vendor])))!.id;
    await db.asService((c) => c.query("insert into public.memberships (organisation_id, user_id, role) values ($1, $2, 'owner')", [newOrg, U.vendor]));
    await db.asService((c) => c.query("insert into public.organisation_capabilities (organisation_id, capability) values ($1, 'vendor'), ($1, 'organiser')", [newOrg]));
    const project = (await db.asService((c) => db.one<{ id: string }>(c, "select id from public.event_projects order by created_at limit 1")))!.id;
    await db.asService((c) => c.query("insert into public.enquiries (project_id, customer_id, organisation_id, currency, message, status, created_at) values ($1, $2, $3, 'KES', 'Wedding for 120 guests, are you free?', 'open', now() - interval '30 hours')", [project, U.customer, newOrg]));
    await mk.runAutomations(now);
    await mk.runAutomations(now);
    expect(await sent("vendor_onboarding_1.email", "owner-test@aislearena.co.ke")).toBe(1);
    expect(await sent("organiser_onboarding_1.email", "owner-test@aislearena.co.ke")).toBe(1);
    expect(await sent("enquiry_nudge.email", "owner-test@aislearena.co.ke")).toBe(1);
    await db.asService((c) => c.query("update public.profiles set email = $2 where id = $1", [U.vendor, before]));
    await db.asService((c) => c.query("update public.organisations set is_demo = true where id = $1", [newOrg]));

    // The day after an event, ticket holders get a thank-you.
    await db.asService((c) => c.query("update public.public_events set starts_at = now() - interval '1 day 2 hours', ends_at = now() - interval '1 day' where id = $1", [ev]));
    await mk.runAutomations(now);
    expect(await sent("event_followup.email", "came-back@aislearena.co.ke")).toBe(1);
    await db.asService((c) => c.query("update public.public_events set is_demo = true where id = $1", [ev]));
  });

  it("founding businesses pay 4% per ticket for 6 months, everyone else 6%", async () => {
    await db.asService(async (c) => {
      const o = (await db.one<{ id: string; founding_member: boolean }>(c, "insert into public.organisations (slug, name, country_code, currency) values ('founding-fee-check', 'Fee check', 'KE', 'KES') returning id, founding_member"))!;
      expect(o.founding_member).toBe(true);
      expect(await ticketing.ticketFeeBps(c, o.id, "", "KES")).toBe(400);
      await c.query("update public.organisations set created_at = now() - interval '7 months' where id = $1", [o.id]);
      expect(await ticketing.ticketFeeBps(c, o.id, "", "KES")).toBe(600);
      await c.query("update public.organisations set founding_member = false, created_at = now() where id = $1", [o.id]);
      expect(await ticketing.ticketFeeBps(c, o.id, "", "KES")).toBe(600);
      await c.query("delete from public.organisations where id = $1", [o.id]);
    });
  });
});
