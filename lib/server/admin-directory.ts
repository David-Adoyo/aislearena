import "server-only";
import { asService, many, one } from "./db";

/**
 * Platform-wide directory for staff (super admin, operations, support): every account,
 * organisation, booking and ticket order. Read-only. Callers must check the staff role
 * (AdminPage does); these run as the service connection.
 */

const like = (q?: string) => (q && q.trim() ? `%${q.trim().replace(/[%_\\]/g, "\\$&")}%` : null);
const LIMIT = 200;

export type AccountRow = { id: string; email: string | null; phone: string | null; name: string; created_at: Date; is_demo: boolean; staff_role: string | null; orgs: string | null; bookings: number; orders: number };

export const listAccounts = (q?: string) =>
  asService((c) => many<AccountRow>(c, `
    select u.id, coalesce(p.email::text, u.email::text) as email, p.phone, coalesce(p.display_name, '') as name, u.created_at, coalesce(p.is_demo, false) as is_demo,
           s.role::text as staff_role,
           (select string_agg(o.name || ' (' || m.role::text || ')', ', ' order by o.name) from public.memberships m join public.organisations o on o.id = m.organisation_id where m.user_id = u.id) as orgs,
           (select count(*)::int from public.bookings b where b.customer_id = u.id) as bookings,
           (select count(*)::int from public.ticket_orders t where t.buyer_id = u.id) as orders
      from auth.users u left join public.profiles p on p.id = u.id left join public.platform_staff s on s.user_id = u.id
     where $1::text is null or coalesce(p.email::text, u.email::text) ilike $1 or p.phone ilike $1 or p.display_name ilike $1
     order by u.created_at desc limit ${LIMIT}`, [like(q)]));

export type OrgRow = { id: string; slug: string; name: string; city: string | null; capabilities: string; verification: string | null; status: string; is_demo: boolean; founding_member: boolean; created_at: Date; members: number; events: number; bookings: number; balance: number; currency: string };

export const listOrganisations = (q?: string, capability?: string) =>
  asService((c) => many<OrgRow>(c, `
    select o.id, o.slug, o.name, o.city, o.status::text, o.is_demo, o.founding_member, o.created_at, o.currency,
           coalesce((select string_agg(capability::text, ', ' order by capability) from public.organisation_capabilities where organisation_id = o.id), '') as capabilities,
           coalesce(v.verification_level::text, op.verification_level::text) as verification,
           (select count(*)::int from public.memberships where organisation_id = o.id) as members,
           (select count(*)::int from public.public_events where organisation_id = o.id) as events,
           (select count(*)::int from public.bookings where organisation_id = o.id) as bookings,
           coalesce((select sum(e.credit - e.debit) from public.ledger_entries e where e.organisation_id = o.id and e.account in ('vendor_payable', 'organiser_payable')), 0)::float8 as balance
      from public.organisations o left join public.vendor_profiles v on v.organisation_id = o.id left join public.organiser_profiles op on op.organisation_id = o.id
     where ($1::text is null or o.name ilike $1 or o.slug ilike $1)
       and ($2::text is null or exists (select 1 from public.organisation_capabilities oc where oc.organisation_id = o.id and oc.capability::text = $2))
     order by o.created_at desc limit ${LIMIT}`, [like(q), capability || null]));

export type BookingRow = { id: string; reference: string; customer_email: string | null; customer_id: string; org_name: string; org_id: string; service_date: string | null; currency: string; total: number; amount_paid: number; status: string; payment_state: string; accepted_at: Date };

export const listBookings = (q?: string, filter: { customerId?: string; orgId?: string } = {}) =>
  asService((c) => many<BookingRow>(c, `
    select b.id, b.reference, coalesce(p.email::text, u.email::text) as customer_email, b.customer_id, o.name as org_name, o.id as org_id, b.service_date::text,
           b.currency, b.total::float8 as total, b.amount_paid::float8 as amount_paid, b.status::text, b.payment_state::text, b.accepted_at
      from public.bookings b join public.organisations o on o.id = b.organisation_id
      join auth.users u on u.id = b.customer_id left join public.profiles p on p.id = b.customer_id
     where ($1::text is null or b.reference ilike $1 or o.name ilike $1 or coalesce(p.email::text, u.email::text) ilike $1)
       and ($2::uuid is null or b.customer_id = $2) and ($3::uuid is null or b.organisation_id = $3)
     order by b.accepted_at desc limit ${LIMIT}`, [like(q), filter.customerId ?? null, filter.orgId ?? null]));

export type OrderRow = { id: string; reference: string; buyer_email: string; buyer_name: string; buyer_id: string | null; event_title: string; event_slug: string; org_name: string; org_id: string; currency: string; total: number; fee_total: number; tickets: number; status: string; created_at: Date; is_demo: boolean };

export const listTicketOrders = (q?: string, filter: { buyerId?: string; orgId?: string } = {}) =>
  asService((c) => many<OrderRow>(c, `
    select t.id, t.reference, t.buyer_email::text, t.buyer_name, t.buyer_id, e.title as event_title, e.slug as event_slug, o.name as org_name, o.id as org_id,
           t.currency, t.total::float8 as total, t.fee_total::float8 as fee_total, t.status::text, t.created_at, t.is_demo,
           (select coalesce(sum(quantity), 0)::int from public.ticket_order_items i where i.order_id = t.id) as tickets
      from public.ticket_orders t join public.public_events e on e.id = t.event_id join public.organisations o on o.id = e.organisation_id
     where ($1::text is null or t.reference ilike $1 or t.buyer_email::text ilike $1 or t.buyer_name ilike $1 or e.title ilike $1)
       and ($2::uuid is null or t.buyer_id = $2) and ($3::uuid is null or o.id = $3)
     order by t.created_at desc limit ${LIMIT}`, [like(q), filter.buyerId ?? null, filter.orgId ?? null]));

export const getAccount = (id: string) =>
  /^[0-9a-f-]{36}$/.test(id) ? asService((c) => one<{ id: string; email: string | null; phone: string | null; name: string; created_at: Date; is_demo: boolean; staff_role: string | null; mfa: boolean }>(c, `
    select u.id, coalesce(p.email::text, u.email::text) as email, p.phone, coalesce(p.display_name, '') as name, u.created_at, coalesce(p.is_demo, false) as is_demo,
           s.role::text as staff_role, coalesce(p.mfa_enabled, false) as mfa
      from auth.users u left join public.profiles p on p.id = u.id left join public.platform_staff s on s.user_id = u.id where u.id = $1`, [id])) : Promise.resolve(null);

export const accountMemberships = (id: string) =>
  asService((c) => many<{ org_id: string; slug: string; name: string; role: string; capabilities: string }>(c, `
    select o.id as org_id, o.slug, o.name, m.role::text,
           coalesce((select string_agg(capability::text, ', ') from public.organisation_capabilities where organisation_id = o.id), '') as capabilities
      from public.memberships m join public.organisations o on o.id = m.organisation_id where m.user_id = $1 order by o.name`, [id]));

export const getOrganisation = (id: string) =>
  /^[0-9a-f-]{36}$/.test(id) ? listOrganisationsById(id) : Promise.resolve(null);

const listOrganisationsById = (id: string) =>
  asService((c) => one<OrgRow & { about: string; country_code: string }>(c, `
    select o.id, o.slug, o.name, o.city, o.status::text, o.is_demo, o.founding_member, o.created_at, o.currency, o.about, o.country_code,
           coalesce((select string_agg(capability::text, ', ' order by capability) from public.organisation_capabilities where organisation_id = o.id), '') as capabilities,
           coalesce(v.verification_level::text, op.verification_level::text) as verification,
           (select count(*)::int from public.memberships where organisation_id = o.id) as members,
           (select count(*)::int from public.public_events where organisation_id = o.id) as events,
           (select count(*)::int from public.bookings where organisation_id = o.id) as bookings,
           coalesce((select sum(e.credit - e.debit) from public.ledger_entries e where e.organisation_id = o.id and e.account in ('vendor_payable', 'organiser_payable')), 0)::float8 as balance
      from public.organisations o left join public.vendor_profiles v on v.organisation_id = o.id left join public.organiser_profiles op on op.organisation_id = o.id where o.id = $1`, [id]));

export const orgMembers = (id: string) =>
  asService((c) => many<{ user_id: string; email: string | null; name: string; role: string }>(c, `
    select m.user_id, coalesce(p.email::text, u.email::text) as email, coalesce(p.display_name, '') as name, m.role::text
      from public.memberships m join auth.users u on u.id = m.user_id left join public.profiles p on p.id = m.user_id where m.organisation_id = $1 order by m.role, email`, [id]));

export const orgEventsForAdmin = (id: string) =>
  asService((c) => many<{ id: string; slug: string; title: string; status: string; starts_at: Date; sold: number; capacity: number; currency: string; gross: number }>(c, `
    select e.id, e.slug, e.title, e.status::text, e.starts_at, e.sold, e.capacity, e.currency,
           coalesce((select sum(total) from public.ticket_orders t where t.event_id = e.id and t.status in ('fulfilled', 'partially_refunded')), 0)::float8 as gross
      from public.public_events e where e.organisation_id = $1 order by e.starts_at desc`, [id]));
