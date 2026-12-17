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
});
