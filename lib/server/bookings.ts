import "server-only";
import type { PoolClient } from "pg";
import { computeFee, resolveFeeRule, snapshot, type FeeRule } from "@/modules/fees/engine";
import * as J from "@/modules/ledger/postings";
import { detectContactDetails } from "@/modules/notifications/render";
import { quoteRefund, type PolicyName } from "@/modules/refunds/calculator";
import { activeRule, vatOnFee, type TaxRule } from "@/modules/tax/engine";
import { asService, asUser, dbErrorMessage, many, one } from "./db";
import { sendNotification } from "./notify";
import { appUrl } from "./payments";

type Result<T = undefined> = { ok: true; data: T } | { ok: false; message: string };
async function attempt<T>(fn: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    return { ok: false, message: dbErrorMessage(e) };
  }
}

// Projects & workspace ------------------------------------------------------
export type Project = { id: string; title: string; occasion: string; city: string | null; event_date: string | null; guest_count: number | null; currency: string; budget_total: number; owner_id: string; is_demo: boolean };

export const listProjects = (uid: string) =>
  asUser(uid, (c) => many<Project>(c, "select id, title, occasion, city, event_date::text, guest_count, currency, budget_total, owner_id, is_demo from public.event_projects order by coalesce(event_date, '9999-12-31'), created_at"));

export function createProject(uid: string, p: { title: string; occasion: string; city?: string; eventDate?: string; guests?: number; currency: string; budget: number }) {
  return attempt(() =>
    asUser(uid, async (c) => {
      const r = await one<{ id: string }>(c, `insert into public.event_projects (owner_id, title, occasion, city, event_date, guest_count, currency, budget_total)
        values ($1, $2, $3, $4, $5, $6, $7, $8) returning id`, [uid, p.title, p.occasion, p.city || null, p.eventDate || null, p.guests ?? null, p.currency, p.budget]);
      await c.query("select public.apply_checklist_template($1)", [r!.id]);
      return r!.id;
    }),
  );
}

export async function getWorkspace(uid: string, projectId: string) {
  if (!/^[0-9a-f-]{36}$/.test(projectId)) return null;
  return asUser(uid, async (c) => {
    const project = await one<Project>(c, "select id, title, occasion, city, event_date::text, guest_count, currency, budget_total, owner_id, is_demo from public.event_projects where id = $1", [projectId]);
    if (!project) return null;
    const [tasks, budgetLines, summary, documents, schedule, guests, inspiration, collaborators, enquiries, bookings, permission] = await Promise.all([
      many<{ id: string; title: string; due_date: string | null; category: string | null; done_at: Date | null }>(c, "select id, title, due_date::text, category, done_at from public.project_tasks where project_id = $1 order by due_date nulls last, position", [projectId]),
      many<{ id: string; category: string; label: string; estimate: number; booking_id: string | null }>(c, "select id, category, label, estimate, booking_id from public.budget_lines where project_id = $1 order by created_at", [projectId]),
      one<{ estimated_uncommitted: number; committed: number; paid: number; outstanding: number }>(c, "select estimated_uncommitted, committed, paid, outstanding from public.project_budget_summary where project_id = $1", [projectId]),
      many<{ id: string; title: string; url: string | null; note: string }>(c, "select id, title, url, note from public.project_documents where project_id = $1 order by created_at desc", [projectId]),
      many<{ id: string; starts_at: string; title: string; owner: string }>(c, "select id, to_char(starts_at, 'HH24:MI') as starts_at, title, owner from public.project_schedule_items where project_id = $1 order by starts_at", [projectId]),
      many<{ id: string; name: string; email: string | null; party_size: number; rsvp: string; dietary: string }>(c, "select id, name, email, party_size, rsvp, dietary from public.guests where project_id = $1 order by name", [projectId]),
      many<{ id: string; title: string; url: string | null; note: string; ai_generated: boolean }>(c, "select id, title, url, note, ai_generated from public.inspiration_items where project_id = $1 order by created_at desc", [projectId]),
      many<{ invited_email: string; permission: string; accepted_at: Date | null }>(c, "select invited_email, permission::text, accepted_at from public.project_collaborators where project_id = $1", [projectId]),
      many<{ id: string; status: string; vendor: string; vendor_slug: string; created_at: Date; message: string }>(c, `select e.id, e.status::text, o.name as vendor, o.slug as vendor_slug, e.created_at, e.message from public.enquiries e
          join public.organisations o on o.id = e.organisation_id where e.project_id = $1 order by e.created_at desc`, [projectId]),
      many<{ id: string; reference: string; status: string; payment_state: string; total: number; amount_paid: number; currency: string; vendor: string; service_date: string | null }>(c,
        `select b.id, b.reference, b.status::text, b.payment_state::text, b.total, b.amount_paid, b.currency, o.name as vendor, b.service_date::text from public.bookings b
          join public.organisations o on o.id = b.organisation_id where b.project_id = $1 order by b.created_at`, [projectId]),
      one<{ edit: boolean; manage: boolean }>(c, "select public.has_project_permission($1, 'edit') as edit, public.has_project_permission($1, 'manage') as manage", [projectId]),
    ]);
    const quotations = await many<QuoteRow>(c, quoteSql + " where e.project_id = $1 and q.status in ('sent', 'accepted') order by v.total", [projectId]);
    const schedulePayments = await many<{ id: string; booking_id: string; label: string; amount: number; due_date: string; paid_at: Date | null; vendor: string; currency: string }>(c,
      `select s.id, s.booking_id, s.label, s.amount, s.due_date::text, s.paid_at, o.name as vendor, b.currency from public.payment_schedule_items s join public.bookings b on b.id = s.booking_id
        join public.organisations o on o.id = b.organisation_id where b.project_id = $1 order by s.due_date`, [projectId]);
    return { project, tasks, budgetLines, summary: summary!, documents, schedule, guests, inspiration, collaborators, enquiries, bookings, quotations, schedulePayments, canEdit: permission!.edit, canManage: permission!.manage, isOwner: project.owner_id === uid };
  });
}

export type QuoteRow = {
  quotation_id: string; version_id: string; version: number; status: string; vendor: string; organisation_id: string; total: number; subtotal: number; discount: number; tax_total: number;
  deposit_pct: number; valid_until: string; cancellation_policy: string; notes: string; currency: string; guest_count: number | null; enquiry_id: string;
  items: { description: string; quantity: number; unit_price: number; line_total: number; unit: string | null }[];
};
const quoteSql = `select q.id as quotation_id, v.id as version_id, v.version, q.status::text, o.name as vendor, o.id as organisation_id, v.total, v.subtotal, v.discount, v.tax_total, v.deposit_pct,
  v.valid_until::text, v.cancellation_policy, v.notes, v.currency, e.guest_count, e.id as enquiry_id,
  (select coalesce(json_agg(json_build_object('description', i.description, 'quantity', i.quantity, 'unit_price', i.unit_price, 'line_total', i.line_total, 'unit', i.unit) order by i.position), '[]') from public.quotation_items i where i.version_id = v.id) as items
  from public.quotations q join public.quotation_versions v on v.quotation_id = q.id and v.version = q.current_version
  join public.enquiries e on e.id = q.enquiry_id join public.organisations o on o.id = q.organisation_id`;

const workspaceTables = { task: "project_tasks", budget: "budget_lines", document: "project_documents", schedule: "project_schedule_items", guest: "guests", inspiration: "inspiration_items" } as const;
export type WorkspaceKind = keyof typeof workspaceTables;

export function addWorkspaceItem(uid: string, projectId: string, kind: WorkspaceKind, v: Record<string, string | number | null>) {
  return attempt(() => asUser(uid, async (c) => {
    switch (kind) {
      case "task": await c.query("insert into public.project_tasks (project_id, title, due_date) values ($1, $2, $3)", [projectId, v.title, v.due_date || null]); break;
      case "budget": await c.query("insert into public.budget_lines (project_id, category, label, estimate) values ($1, $2, $3, $4)", [projectId, v.category, v.label, v.estimate]); break;
      case "document": await c.query("insert into public.project_documents (project_id, title, url, note, created_by) values ($1, $2, $3, $4, $5)", [projectId, v.title, v.url || null, v.note ?? "", uid]); break;
      case "schedule": await c.query("insert into public.project_schedule_items (project_id, starts_at, title, owner) values ($1, $2, $3, $4)", [projectId, v.starts_at, v.title, v.owner ?? ""]); break;
      case "guest": await c.query("insert into public.guests (project_id, name, email, party_size, dietary) values ($1, $2, $3, $4, $5)", [projectId, v.name, v.email || null, v.party_size ?? 1, v.dietary ?? ""]); break;
      case "inspiration": await c.query("insert into public.inspiration_items (project_id, title, url, note) values ($1, $2, $3, $4)", [projectId, v.title, v.url || null, v.note ?? ""]); break;
    }
  }));
}

export function removeWorkspaceItem(uid: string, kind: WorkspaceKind, id: string) {
  return attempt(() => asUser(uid, async (c) => {
    const r = await c.query(`delete from public.${workspaceTables[kind]} where id = $1`, [id]);
    if (r.rowCount === 0) throw new Error("Not found or not allowed.");
  }));
}

export function toggleTask(uid: string, id: string) {
  return attempt(() => asUser(uid, (c) => c.query("update public.project_tasks set done_at = case when done_at is null then now() else null end where id = $1", [id]).then(() => undefined)));
}

export function setRsvp(uid: string, id: string, rsvp: string) {
  return attempt(() => asUser(uid, (c) => c.query("update public.guests set rsvp = $2 where id = $1", [id, rsvp]).then(() => undefined)));
}

export function inviteCollaborator(uid: string, projectId: string, email: string, permission: "view" | "edit" | "manage") {
  return attempt(() => asUser(uid, (c) => c.query("insert into public.project_collaborators (project_id, invited_email, permission) values ($1, $2, $3) on conflict (project_id, invited_email) do update set permission = excluded.permission", [projectId, email, permission]).then(() => undefined)));
}

export async function pendingInvites(uid: string) {
  return asService((c) => many<{ project_id: string; title: string; permission: string }>(c, `select c.project_id, p.title, c.permission::text from public.project_collaborators c join public.event_projects p on p.id = c.project_id
     where c.accepted_at is null and c.invited_email = (select email from auth.users where id = $1)`, [uid]));
}

export const acceptInvite = (uid: string, projectId: string) => attempt(() => asUser(uid, (c) => c.query("select public.accept_project_invite($1)", [projectId]).then(() => undefined)));

// Enquiries -----------------------------------------------------------------
export async function sendEnquiry(uid: string, p: { organisationId: string; listingId?: string | null; projectId?: string | null; eventDate?: string; guests?: number; budget?: number; currency: string; message: string; occasion?: string; city?: string }) {
  return attempt(async () => {
    const enquiryId = await asUser(uid, async (c) => {
      let projectId = p.projectId;
      if (!projectId) {
        const r = await one<{ id: string }>(c, `insert into public.event_projects (owner_id, title, occasion, city, event_date, guest_count, currency) values ($1, $2, $3, $4, $5, $6, $7) returning id`,
          [uid, `My ${p.occasion ?? "event"}`, p.occasion ?? "wedding", p.city ?? null, p.eventDate || null, p.guests ?? null, p.currency]);
        projectId = r!.id;
        await c.query("select public.apply_checklist_template($1)", [projectId]);
      }
      const isDemo = (await one<{ is_demo: boolean }>(c, "select is_demo from public.organisations where id = $1", [p.organisationId]))?.is_demo ?? false;
      const e = await one<{ id: string }>(c, `insert into public.enquiries (project_id, customer_id, organisation_id, listing_id, event_date, guest_count, budget, currency, message, is_demo)
        values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) returning id`, [projectId, uid, p.organisationId, p.listingId ?? null, p.eventDate || null, p.guests ?? null, p.budget ?? null, p.currency, p.message, isDemo]);
      return e!.id;
    });
    await asService(async (c) => {
      const conv = await one<{ id: string }>(c, "insert into public.conversations (subject, enquiry_id, organisation_id) values ('Enquiry', $1, $2) returning id", [enquiryId, p.organisationId]);
      await c.query("insert into public.conversation_participants (conversation_id, user_id) values ($1, $2)", [conv!.id, uid]);
      await c.query("insert into public.messages (conversation_id, sender_id, body, contact_detected) values ($1, $2, $3, $4)", [conv!.id, uid, p.message, detectContactDetails(p.message)]);
      const owners = await many<{ email: string; id: string }>(c, "select pr.email, pr.id from public.memberships m join public.profiles pr on pr.id = m.user_id where m.organisation_id = $1 and m.role in ('owner', 'admin')", [p.organisationId]);
      const org = await one<{ slug: string }>(c, "select slug from public.organisations where id = $1", [p.organisationId]);
      for (const o of owners) {
        await sendNotification({ to: o.email, userId: o.id, templateKey: "enquiry_received.email", vars: { customer: "a customer", date: p.eventDate ?? "a date to be confirmed", guests: p.guests ?? "?", url: `${appUrl()}/business/${org!.slug}/enquiries/${enquiryId}` } });
      }
    });
    return enquiryId;
  });
}

export async function vendorEnquiries(uid: string, orgId: string) {
  return asUser(uid, (c) => many<{ id: string; status: string; event_date: string | null; guest_count: number | null; budget: number | null; currency: string; message: string; created_at: Date; occasion: string; city: string | null; is_demo: boolean }>(c,
    `select e.id, e.status::text, e.event_date::text, e.guest_count, e.budget, e.currency, e.message, e.created_at, p.occasion, p.city, e.is_demo
       from public.enquiries e join public.event_projects p on p.id = e.project_id where e.organisation_id = $1 order by e.created_at desc`, [orgId]).catch(() =>
    // Vendors cannot read customers' projects through RLS; read occasion via service with org check.
    asService((s) => many(s, `select e.id, e.status::text, e.event_date::text, e.guest_count, e.budget, e.currency, e.message, e.created_at, p.occasion, p.city, e.is_demo
       from public.enquiries e join public.event_projects p on p.id = e.project_id where e.organisation_id = $1 and exists (select 1 from public.memberships m where m.organisation_id = $1 and m.user_id = $2) order by e.created_at desc`, [orgId, uid]))));
}

export async function enquiryDetail(uid: string, enquiryId: string) {
  if (!/^[0-9a-f-]{36}$/.test(enquiryId)) return null;
  return asService(async (c) => {
    const e = await one<{ id: string; organisation_id: string; customer_id: string; status: string; event_date: string | null; guest_count: number | null; budget: number | null; currency: string; message: string; occasion: string; city: string | null; vendor: string; vendor_slug: string; project_id: string }>(c,
      `select e.id, e.organisation_id, e.customer_id, e.status::text, e.event_date::text, e.guest_count, e.budget, e.currency, e.message, p.occasion, p.city, o.name as vendor, o.slug as vendor_slug, e.project_id
         from public.enquiries e join public.event_projects p on p.id = e.project_id join public.organisations o on o.id = e.organisation_id where e.id = $1`, [enquiryId]);
    if (!e) return null;
    const member = await one(c, "select 1 from public.memberships where organisation_id = $1 and user_id = $2", [e.organisation_id, uid]);
    const collaborator = await one(c, "select 1 from public.project_collaborators where project_id = $1 and user_id = $2 and accepted_at is not null", [e.project_id, uid]);
    if (!member && e.customer_id !== uid && !collaborator) return null;
    const conv = await one<{ id: string }>(c, "select id from public.conversations where enquiry_id = $1", [enquiryId]);
    const messages = conv ? await many<{ id: string; body: string; kind: string; created_at: Date; mine: boolean; contact_detected: boolean }>(c,
      "select id, body, kind, created_at, sender_id = $2 as mine, contact_detected from public.messages where conversation_id = $1 order by created_at", [conv.id, uid]) : [];
    const quotes = await many<QuoteRow>(c, quoteSql + " where e.id = $1", [enquiryId]);
    const booking = await one<{ id: string; reference: string }>(c, "select b.id, b.reference from public.bookings b join public.quotation_versions v on v.id = b.quotation_version_id join public.quotations q on q.id = v.quotation_id where q.enquiry_id = $1", [enquiryId]);
    return { enquiry: e, conversationId: conv?.id ?? null, messages, quotes, booking, role: member ? ("vendor" as const) : ("customer" as const) };
  });
}

export function postMessage(uid: string, conversationId: string, body: string) {
  return attempt(async () => {
    const contact = detectContactDetails(body);
    await asService(async (c) => {
      const conv = await one<{ id: string; organisation_id: string | null; enquiry_id: string | null }>(c, "select id, organisation_id, enquiry_id from public.conversations where id = $1", [conversationId]);
      if (!conv) throw new Error("Conversation not found");
      const allowed = await one(c, `select 1 where exists (select 1 from public.conversation_participants where conversation_id = $1 and user_id = $2 and not blocked)
        or exists (select 1 from public.memberships where organisation_id = $3 and user_id = $2)`, [conversationId, uid, conv.organisation_id]);
      if (!allowed) throw new Error("You are not part of this conversation.");
      await c.query("insert into public.messages (conversation_id, sender_id, body, contact_detected) values ($1, $2, $3, $4)", [conversationId, uid, body, contact]);
      await c.query("update public.conversations set last_message_at = now() where id = $1", [conversationId]);
      if (conv.enquiry_id) await c.query("update public.enquiries set status = 'responded' where id = $1 and status = 'open' and organisation_id in (select organisation_id from public.memberships where user_id = $2)", [conv.enquiry_id, uid]);
    });
    return { contactDetected: contact };
  });
}

export function sendQuotation(uid: string, enquiryId: string, q: { items: { description: string; quantity: number; unit_price: number; unit?: string }[]; discount: number; tax: number; depositPct: number; validUntil: string; policy: PolicyName; terms: string; notes: string }) {
  return attempt(async () => {
    const versionId = await asUser(uid, async (c) => (await one<{ id: string }>(c, "select public.send_quotation($1, $2::jsonb, $3, $4, $5, $6, $7, $8, $9) as id",
      [enquiryId, JSON.stringify(q.items), q.discount, q.tax, q.depositPct, q.validUntil, q.policy, q.terms, q.notes]))!.id);
    await asService(async (c) => {
      const e = await one<{ email: string; customer_id: string; vendor: string; version: number; total: number; currency: string }>(c, `select pr.email, e.customer_id, o.name as vendor, v.version, v.total, v.currency
          from public.quotation_versions v join public.quotations q on q.id = v.quotation_id join public.enquiries e on e.id = q.enquiry_id join public.profiles pr on pr.id = e.customer_id
          join public.organisations o on o.id = e.organisation_id where v.id = $1`, [versionId]);
      const conv = await one<{ id: string }>(c, "select id from public.conversations where enquiry_id = $1", [enquiryId]);
      if (conv) await c.query("insert into public.messages (conversation_id, body, kind) values ($1, $2, 'system')", [conv.id, `Quotation version ${e!.version} sent.`]);
      await sendNotification({ to: e!.email, userId: e!.customer_id, templateKey: "quotation_sent.email", vars: { vendor: e!.vendor, version: e!.version, total: `${e!.currency} ${(e!.total / 100).toLocaleString("en")}`, url: `${appUrl()}/account/enquiries/${enquiryId}` } });
    });
    return versionId;
  });
}

export function setEnquiryStatus(uid: string, enquiryId: string, status: "closed_declined" | "closed_withdrawn") {
  return attempt(() => asUser(uid, async (c) => {
    const r = await c.query("update public.enquiries set status = $2 where id = $1", [enquiryId, status]);
    if (r.rowCount === 0) throw new Error("Not allowed.");
  }));
}

async function feeRules(c: PoolClient, kind: "service_commission" | "ticket_fee") {
  return many<FeeRule>(c, `select id, kind, scope, scope_value as "scopeValue", pct_bps as "pctBps", fixed_amount as "fixedAmount", currency, cap, floor,
      effective_from::text as "effectiveFrom", effective_to::text as "effectiveTo" from public.fee_rules where kind = $1`, [kind]);
}

/** Accept a quotation version → booking (idempotent: a double tap returns the same booking). */
export function acceptQuotation(uid: string, versionId: string, ip: string | null) {
  return attempt(async () => {
    const feeRule = await asService(async (c) => {
      const ctx = await one<{ org: string; category: string; currency: string; founding: boolean }>(c, `select q.organisation_id as org, coalesce(vp.primary_category, '') as category, v.currency, o.founding_member as founding
        from public.quotation_versions v join public.quotations q on q.id = v.quotation_id join public.organisations o on o.id = q.organisation_id
        left join public.vendor_profiles vp on vp.organisation_id = q.organisation_id where v.id = $1`, [versionId]);
      if (!ctx) throw new Error("Quotation not found");
      const rule = resolveFeeRule(await feeRules(c, "service_commission"), { kind: "service_commission", organisationId: ctx.org, category: ctx.category, currency: ctx.currency, promotion: ctx.founding ? "founding" : undefined });
      return snapshot(rule, "service_commission", 1200);
    });
    return asUser(uid, async (c) => (await one<{ id: string }>(c, "select public.accept_quotation($1, $2::jsonb, $3::inet) as id", [versionId, JSON.stringify(feeRule), ip]))!.id);
  });
}

// Bookings ------------------------------------------------------------------
export type BookingRow = {
  id: string; reference: string; status: string; payment_state: string; total: number; amount_paid: number; deposit_amount: number; currency: string; service_date: string | null;
  vendor: string; vendor_slug: string; organisation_id: string; customer_id: string; project_id: string; project_title: string; fee_rule: { pctBps: number; fixedAmount: number; cap: number | null; floor: number | null };
  policy_snapshot: { cancellation_policy: PolicyName; deposit_pct: number; version: number; terms: string }; vendor_marked_delivered_at: Date | null; customer_confirmed_at: Date | null; completed_at: Date | null; is_demo: boolean;
  etims_invoice_number: string | null;
};
const bookingSql = `select b.id, b.reference, b.status::text, b.payment_state::text, b.total, b.amount_paid, b.deposit_amount, b.currency, b.service_date::text, o.name as vendor, o.slug as vendor_slug,
  b.organisation_id, b.customer_id, b.project_id, p.title as project_title, b.fee_rule, b.policy_snapshot, b.vendor_marked_delivered_at, b.customer_confirmed_at, b.completed_at, b.is_demo, b.etims_invoice_number
  from public.bookings b join public.organisations o on o.id = b.organisation_id join public.event_projects p on p.id = b.project_id`;

export const customerBookings = (uid: string) => asService((c) => many<BookingRow>(c, bookingSql + " where b.customer_id = $1 order by b.service_date nulls last", [uid]));
export const orgBookings = (uid: string, orgId: string) => asUser(uid, (c) => many<BookingRow>(c, bookingSql.replace("join public.event_projects p on p.id = b.project_id", "left join lateral (select 'Customer event'::text as title) p on true") + " where b.organisation_id = $1 order by b.service_date nulls last", [orgId]));

export async function bookingDetail(uid: string, bookingId: string) {
  if (!/^[0-9a-f-]{36}$/.test(bookingId)) return null;
  return asService(async (c) => {
    const b = await one<BookingRow>(c, bookingSql + " where b.id = $1", [bookingId]);
    if (!b) return null;
    const member = await one(c, "select 1 from public.memberships where organisation_id = $1 and user_id = $2", [b.organisation_id, uid]);
    if (b.customer_id !== uid && !member) return null;
    const schedule = await many<{ id: string; label: string; amount: number; due_date: string; paid_at: Date | null }>(c, "select id, label, amount, due_date::text, paid_at from public.payment_schedule_items where booking_id = $1 order by position", [bookingId]);
    const history = await many<{ from_status: string | null; to_status: string; at: Date }>(c, "select from_status::text, to_status::text, at from public.booking_status_history where booking_id = $1 order by at", [bookingId]);
    const dispute = await one<{ id: string; status: string; reason: string }>(c, "select id, status, reason from public.disputes where booking_id = $1 order by created_at desc limit 1", [bookingId]);
    const review = await one<{ id: string; rating: number }>(c, "select id, rating from public.reviews where booking_id = $1", [bookingId]);
    const refunds = await many<{ id: string; amount: number; status: string; reason: string }>(c, "select id, amount, status, reason from public.refunds where booking_id = $1 order by created_at", [bookingId]);
    return { booking: b, schedule, history, dispute, review, refunds, role: b.customer_id === uid ? ("customer" as const) : ("vendor" as const) };
  });
}

export function markDelivered(uid: string, bookingId: string) {
  return attempt(async () => {
    const b = await asService((c) => one<{ organisation_id: string; customer_confirmed_at: Date | null; status: string }>(c, "select organisation_id, customer_confirmed_at, status::text from public.bookings where id = $1", [bookingId]));
    const member = await asService((c) => one(c, "select 1 from public.memberships where organisation_id = $1 and user_id = $2 and role in ('owner', 'admin', 'staff')", [b?.organisation_id, uid]));
    if (!b || !member) throw new Error("Not allowed.");
    if (!["confirmed", "in_service"].includes(b.status)) throw new Error("Only confirmed bookings can be marked delivered.");
    await asService((c) => c.query("update public.bookings set vendor_marked_delivered_at = now() where id = $1", [bookingId]));
    if (b.customer_confirmed_at) await completeBooking(bookingId, uid);
  });
}

export function confirmCompletion(uid: string, bookingId: string) {
  return attempt(async () => {
    const b = await asService((c) => one<{ customer_id: string; vendor_marked_delivered_at: Date | null; status: string }>(c, "select customer_id, vendor_marked_delivered_at, status::text from public.bookings where id = $1", [bookingId]));
    if (!b || b.customer_id !== uid) throw new Error("Not allowed.");
    if (!b.vendor_marked_delivered_at) throw new Error("The professional has not marked this booking as delivered yet.");
    await asService((c) => c.query("update public.bookings set customer_confirmed_at = now() where id = $1", [bookingId]));
    await completeBooking(bookingId, uid);
  });
}

/** Completion: status → completed and commission earned in the ledger (exactly once). */
export async function completeBooking(bookingId: string, actor: string | null) {
  await asService(async (c) => {
    const b = await one<{ id: string; status: string; amount_paid: number; total: number; currency: string; organisation_id: string; fee_rule: BookingRow["fee_rule"]; country: string }>(c,
      `select b.id, b.status::text, b.amount_paid, b.total, b.currency, b.organisation_id, b.fee_rule, o.country_code as country from public.bookings b join public.organisations o on o.id = b.organisation_id where b.id = $1 for update of b`, [bookingId]);
    if (!b || !["confirmed", "in_service"].includes(b.status)) return;
    await c.query("update public.bookings set status = 'completed', completed_at = now() where id = $1", [bookingId]);
    const released = (await one<{ v: number }>(c, `select coalesce(sum(e.credit), 0)::bigint as v from public.ledger_journals j join public.ledger_entries e on e.journal_id = j.id
        where j.source_type = 'booking' and j.source_id = $1 and j.posting_kind = 'deposit_release' and e.account = 'vendor_payable'`, [bookingId]))!.v;
    const held = b.amount_paid - released;
    const commission = Math.min(held, computeFee(b.total, b.fee_rule));
    const rules = await many<TaxRule>(c, `select country_code as "countryCode", kind, applies_to as "appliesTo", rate_bps as "rateBps", active, effective_from::text as "effectiveFrom", effective_to::text as "effectiveTo" from public.tax_rules`);
    const vat = Math.min(commission, vatOnFee(commission, activeRule(rules, b.country, "vat", "platform_fees")));
    const j = J.bookingCompleted({ bookingId, orgId: b.organisation_id, currency: b.currency, heldAmount: held, commission, vatOnCommission: vat });
    await c.query("select public.post_journal($1, $2, $3, $4, $5::jsonb)", [j.sourceType, j.sourceId, j.kind, j.memo, JSON.stringify(j.entries)]);
    await c.query("insert into public.audit_logs (actor_id, action, entity_type, entity_id, organisation_id, detail) values ($1, 'booking.completed', 'booking', $2, $3, $4)",
      [actor, bookingId, b.organisation_id, JSON.stringify({ commission, held })]);
  });
}

/** Auto-complete sweeper ({{AUTO_COMPLETE_HOURS}} after service date, unless disputed). */
export async function autoCompleteDue() {
  const due = await asService((c) => many<{ id: string }>(c, `select id from public.bookings where status in ('confirmed', 'in_service') and service_date is not null
      and service_date + make_interval(hours => public.setting_int('auto_complete_hours')) < now()`));
  for (const d of due) await completeBooking(d.id, null);
  return due.length;
}

/** Customer cancellation: refund per snapshotted policy; large refunds await approval. */
export function cancelBooking(uid: string, bookingId: string, reason: string) {
  return attempt(async () => {
    return asService(async (c) => {
      const b = await one<BookingRow & { thresholds: Record<string, number> }>(c, bookingSql + " where b.id = $1 for update of b", [bookingId]);
      if (!b) throw new Error("Booking not found");
      const isCustomer = b.customer_id === uid;
      const isVendor = !!(await one(c, "select 1 from public.memberships where organisation_id = $1 and user_id = $2 and role in ('owner', 'admin')", [b.organisation_id, uid]));
      if (!isCustomer && !isVendor) throw new Error("Not allowed.");
      const to = isCustomer ? "cancelled_by_customer" : "cancelled_by_vendor";
      await c.query("select set_config('request.jwt.claim.sub', $1, true)", [uid]);
      await c.query("update public.bookings set status = $2 where id = $1", [bookingId, to]);
      const quote = quoteRefund({
        paid: b.amount_paid, policy: b.policy_snapshot.cancellation_policy, eventDate: new Date(b.service_date ?? Date.now()),
        initiatedBy: isCustomer ? "customer" : "vendor",
      });
      if (quote.refundable > 0) {
        const payment = await one<{ id: string }>(c, "select p.id from public.payments p join public.payment_intents i on i.id = p.intent_id where i.booking_id = $1 order by p.created_at desc limit 1", [bookingId]);
        if (payment) {
          const threshold = (await one<{ v: Record<string, number> }>(c, "select public.setting('refund_dual_approval_threshold') as v"))!.v[b.currency];
          const needsApproval = threshold !== undefined && quote.refundable >= threshold;
          await c.query("insert into public.refunds (payment_id, booking_id, amount, currency, reason, status, requested_by) values ($1, $2, $3, $4, $5, $6, $7)",
            [payment.id, bookingId, quote.refundable, b.currency, `${reason} — ${quote.reason}`, needsApproval ? "awaiting_approval" : "requested", uid]);
        }
      }
      return quote;
    });
  });
}

export function openDispute(uid: string, bookingId: string, reason: string) {
  return attempt(() => asUser(uid, async (c) => (await one<{ id: string }>(c, "select public.open_dispute($1, $2) as id", [bookingId, reason]))!.id));
}

export function submitReview(uid: string, p: { bookingId?: string; orderId?: string; rating: number; title: string; body: string }) {
  return attempt(() => asUser(uid, async (c) => (await one<{ id: string }>(c, "select public.submit_review($1, $2, $3, $4, $5) as id", [p.bookingId ?? null, p.orderId ?? null, p.rating, p.title, p.body]))!.id));
}

export function setEtimsNumber(uid: string, bookingId: string, number: string) {
  return attempt(() => asService(async (c) => {
    const ok = await one(c, "select 1 from public.bookings b join public.memberships m on m.organisation_id = b.organisation_id where b.id = $1 and m.user_id = $2 and m.role in ('owner', 'admin', 'finance')", [bookingId, uid]);
    if (!ok) throw new Error("Not allowed.");
    await c.query("update public.bookings set etims_invoice_number = $2 where id = $1", [bookingId, number]);
  }));
}
