import { getCategory } from "@/config/categories";
/**
 * Seed SAMPLE data into a local/preview database (masterplan A2.5). Every row is
 * flagged is_demo and the database rejects it in production. Run: npm run db:seed
 *
 * Sample accounts (sign in with the email; the one-time code is shown on screen in
 * local/preview when no email provider is configured):
 *   customer@demo.aisleandarena.test   — planner with a sample wedding project
 *   vendor@demo.aisleandarena.test     — owner of Lens & Light Studio (Sample)
 *   organiser@demo.aisleandarena.test  — owner of Nairobi Sound Society (Sample), gate staff
 *   finance@demo.aisleandarena.test    — platform finance staff (maker)
 *   ops@demo.aisleandarena.test        — platform operations + second approver
 *   admin@demo.aisleandarena.test      — super admin
 */
import { createHash } from "node:crypto";
import { Client } from "pg";
import { ManagementApiClient } from "./mgmt-client";
import { getCity } from "@/config/markets";
import { demoEvents, demoOrganisers } from "@/content/demo-events";
import { demoVendors } from "@/content/demo-vendors";

const id = (s: string) => {
  const h = createHash("md5").update(`aa-demo:${s}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
};

const accounts = {
  customer: "customer@demo.aisleandarena.test",
  vendor: "vendor@demo.aisleandarena.test",
  organiser: "organiser@demo.aisleandarena.test",
  finance: "finance@demo.aisleandarena.test",
  ops: "ops@demo.aisleandarena.test",
  admin: "admin@demo.aisleandarena.test",
  supply: "supply@demo.aisleandarena.test",
} as const;

async function main() {
  if (process.env.APP_ENVIRONMENT === "production") throw new Error("Refusing to seed demo data in production");
  // SUPABASE_PROJECT_REF=<ref> seeds through the Supabase Management API instead of a direct connection.
  const ref = process.env.SUPABASE_PROJECT_REF;
  const db = ref ? new ManagementApiClient(ref) : new Client({ connectionString: process.env.DATABASE_URL ?? "postgres://postgres@127.0.0.1:54322/aisle_arena" });
  await db.connect();
  await db.query("begin");
  const q = (sql: string, p: unknown[] = []) => db.query(sql, p);

  for (const [k, email] of Object.entries(accounts)) {
    await q("insert into auth.users (id, email) values ($1, $2) on conflict (id) do nothing", [id(`user:${k}`), email]);
    await q("insert into public.profiles (id, email, display_name, is_demo) values ($1, $2, $3, true) on conflict (id) do nothing", [id(`user:${k}`), email, `Sample ${k}`]);
  }
  await q("insert into public.platform_staff (user_id, role) values ($1, 'finance'), ($2, 'operations'), ($3, 'super_admin') on conflict do nothing",
    [id("user:finance"), id("user:ops"), id("user:admin")]);

  for (const v of demoVendors) {
    const org = id(`org:${v.slug}`);
    const country = getCity(v.city)?.country ?? "KE";
    await q(`insert into public.organisations (id, slug, name, country_code, city, about, currency, is_demo, founding_member) values ($1, $2, $3, $4, $5, $6, $7, true, $8) on conflict (id) do nothing`,
      [org, v.slug, v.name, country, v.city, v.about, v.currency, v.slug === "sample-lens-and-light-studio"]);
    await q("insert into public.organisation_capabilities values ($1, 'vendor') on conflict do nothing", [org]);
    await q(`insert into public.vendor_profiles (organisation_id, primary_category, service_areas, languages, verification_level) values ($1, $2, $3, $4, 'registered') on conflict do nothing`,
      [org, v.category, v.serviceAreas, v.languages]);
    const owner = v.slug === "sample-lens-and-light-studio" ? "vendor" : "supply";
    await q("insert into public.memberships values ($1, $2, 'owner') on conflict do nothing", [org, id(`user:${owner}`)]);
    const listing = id(`listing:${v.slug}`);
    await q(`insert into public.listings (id, organisation_id, slug, category, title, summary, description, city, service_areas, currency, from_price, price_unit, attributes, status, is_demo)
      values ($1, $2, 'main', $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'live', true) on conflict (id) do nothing`,
      [listing, org, v.category, v.name, v.tagline, v.about, v.city, v.serviceAreas, v.currency, v.fromPrice ?? null, v.priceUnit ?? null, JSON.stringify(v.venue ? { capacity: v.venue.seated } : {})]);
    for (const [i, p] of v.packages.entries()) {
      await q("insert into public.packages (id, listing_id, name, price, currency, unit, includes, position) values ($1, $2, $3, $4, $5, $6, $7, $8) on conflict (id) do nothing",
        [id(`pkg:${v.slug}:${i}`), listing, p.name, p.price, v.currency, p.unit ?? null, p.includes, i]);
    }
    // Sample calendar for sample venues: a few weekends taken and one provisional hold, relative to today.
    if (getCategory(v.category)?.group === "venues") {
      const seedN = [...v.slug].reduce((n, ch) => n + ch.charCodeAt(0), 0);
      for (const [i, days] of [[9, "blocked"], [16, "blocked"], [23, "tentative"], [37, "blocked"], [44, "blocked"], [58, "tentative"]].entries()) {
        await q(`insert into public.availability_blocks (organisation_id, day, kind, note) values ($1, current_date + $2::int, $3, 'Sample') on conflict do nothing`,
          [org, (days[0] as number) + (seedN % 5) + i, days[1]]);
      }
    }
  }
  // Vendor payout account (no cool-off on first setup).
  await q(`insert into public.payout_accounts (id, organisation_id, method, account_name, account_number, usable_from, verified_at) values ($1, $2, 'mpesa', 'Lens & Light Studio (Sample)', '254700000000', now(), now()) on conflict (id) do nothing`,
    [id("payout:lens"), id("org:sample-lens-and-light-studio")]);

  for (const o of demoOrganisers) {
    const org = id(`org:${o.slug}`);
    await q("insert into public.organisations (id, slug, name, country_code, city, about, is_demo) values ($1, $2, $3, $4, $5, $6, true) on conflict (id) do nothing",
      [org, o.slug, o.name, getCity(o.city)?.country ?? "KE", o.city, o.about]);
    await q("insert into public.organisation_capabilities values ($1, 'organiser') on conflict do nothing", [org]);
    await q("insert into public.organiser_profiles (organisation_id, settlement_enabled) values ($1, true) on conflict do nothing", [org]);
    await q("insert into public.memberships values ($1, $2, 'owner') on conflict do nothing", [org, id(`user:${o.slug === "sample-nairobi-sound-society" ? "organiser" : "supply"}`)]);
  }
  await q(`insert into public.payout_accounts (id, organisation_id, method, account_name, account_number, usable_from, verified_at) values ($1, $2, 'mpesa', 'Nairobi Sound Society (Sample)', '254700000001', now(), now()) on conflict (id) do nothing`,
    [id("payout:nss"), id("org:sample-nairobi-sound-society")]);

  for (const e of demoEvents) {
    const ev = id(`event:${e.slug}`);
    const city = getCity(e.city);
    const capacity = e.ticketTypes.reduce((s, t) => s + t.capacity * Number(/group of (\d+)/i.exec(t.name)?.[1] ?? 1), 0);
    await q(`insert into public.public_events (id, organisation_id, slug, title, type, summary, description, city, country_code, venue_name, address, timezone, starts_at, ends_at, currency, fee_model, capacity, status, refund_policy, is_demo)
      values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, true) on conflict (id) do nothing`,
      [ev, id(`org:${e.organiser}`), e.slug, e.title, e.type, e.summary, e.description.join("\n\n"), e.city, city?.country ?? "KE", e.venueName, e.address, city?.timezone ?? "UTC",
        e.start, e.end, e.currency, e.feeModel, capacity, e.status === "cancelled" ? "cancelled" : e.status === "postponed" ? "postponed" : "published", e.refundPolicy]);
    for (const [i, t] of e.ticketTypes.entries()) {
      const group = /group of (\d+)/i.exec(t.name)?.[1];
      await q(`insert into public.ticket_types (id, event_id, name, description, price, currency, capacity, max_per_order, admissions_per_ticket, position) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) on conflict (id) do nothing`,
        [id(`tt:${e.slug}:${t.id}`), ev, t.name, t.description ?? "", t.price, e.currency, t.capacity, t.maxPerOrder, group ? Number(group) : 1, i]);
    }
    for (const g of ["Main gate", "VIP gate"]) await q("insert into public.gates (id, event_id, name) values ($1, $2, $3) on conflict (id) do nothing", [id(`gate:${e.slug}:${g}`), ev, g]);
    if (e.organiser === "sample-nairobi-sound-society") {
      await q("insert into public.gate_staff (event_id, user_id, gate_id) values ($1, $2, $3) on conflict do nothing", [ev, id("user:organiser"), id(`gate:${e.slug}:Main gate`)]);
    }
  }
  // A small, clearly labelled test event that is in review, for the admin queue.
  const draft = id("event:sample-review-queue");
  await q(`insert into public.public_events (id, organisation_id, slug, title, type, summary, city, country_code, venue_name, timezone, starts_at, ends_at, currency, capacity, status, is_demo)
    values ($1, $2, 'sample-comedy-test-night', 'Comedy Test Night (Sample)', 'comedy', 'A sample event waiting for review.', 'nairobi', 'KE', 'The Alchemist (Sample)', 'Africa/Nairobi',
    now() + interval '40 days', now() + interval '40 days 3 hours', 'KES', 300, 'in_review', true) on conflict (id) do nothing`, [draft, id("org:sample-nairobi-sound-society")]);
  await q("insert into public.ticket_types (id, event_id, name, price, currency, capacity) values ($1, $2, 'Standard', 100000, 'KES', 300) on conflict (id) do nothing", [id("tt:review:std"), draft]);

  // Sample wedding project with an enquiry to the sample photographer.
  const project = id("project:wedding");
  await q(`insert into public.event_projects (id, owner_id, title, occasion, city, event_date, guest_count, currency, budget_total, is_demo)
    values ($1, $2, 'Our wedding (Sample)', 'wedding', 'nairobi', current_date + 200, 200, 'KES', 250000000, true) on conflict (id) do nothing`, [project, id("user:customer")]);
  const tasks = await q("select count(*)::int as n from public.project_tasks where project_id = $1", [project]);
  if (tasks.rows[0].n === 0) {
    await q("select set_config('request.jwt.claim.sub', $1, true)", [id("user:customer")]);
    await q("select public.apply_checklist_template($1)", [project]);
  }
  const enquiry = id("enquiry:wedding-photo");
  await q(`insert into public.enquiries (id, project_id, customer_id, organisation_id, listing_id, event_date, guest_count, budget, currency, message, is_demo)
    values ($1, $2, $3, $4, $5, current_date + 200, 200, 25000000, 'KES', 'Hello! We are planning a 200-guest garden wedding in Nairobi and would love full-day coverage plus a short film. (Sample enquiry)', true)
    on conflict (id) do nothing`, [enquiry, project, id("user:customer"), id("org:sample-lens-and-light-studio"), id("listing:sample-lens-and-light-studio")]);
  const conv = id("conv:wedding-photo");
  await q("insert into public.conversations (id, subject, enquiry_id, organisation_id) values ($1, 'Enquiry', $2, $3) on conflict (id) do nothing", [conv, enquiry, id("org:sample-lens-and-light-studio")]);
  await q("insert into public.conversation_participants values ($1, $2) on conflict do nothing", [conv, id("user:customer")]);
  const m = await q("select count(*)::int as n from public.messages where conversation_id = $1", [conv]);
  if (m.rows[0].n === 0) await q("insert into public.messages (conversation_id, sender_id, body) select $1, $2, message from public.enquiries where id = $3", [conv, id("user:customer"), enquiry]);

  await q("commit");
  await db.end();
  console.log("Seeded sample data. Accounts:", Object.values(accounts).join(", "));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
