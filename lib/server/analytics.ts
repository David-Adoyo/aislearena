import "server-only";
import { asService, many, one } from "@/lib/server/db";
import { categories } from "@/config/categories";

/**
 * Platform analytics (masterplan §16). Money is in minor units (cents) of KES, the launch
 * currency; other currencies are left out of money totals so they are never mixed.
 * Sample (demo) records are excluded unless `samples` is true.
 */
export type Period = "30d" | "90d" | "12m" | "all";
export const PERIODS: { key: Period; label: string }[] = [
  { key: "30d", label: "Last 30 days" }, { key: "90d", label: "Last 90 days" }, { key: "12m", label: "Last 12 months" }, { key: "all", label: "All time" },
];
const DAYS: Record<Period, number | null> = { "30d": 30, "90d": 90, "12m": 365, all: null };

const VENUE_CATEGORIES = categories.filter((c) => c.group === "venues").map((c) => c.slug);

export type PlatformAnalytics = {
  marketplace: { customers: number; providers: number; verifiedProviders: number; venues: number; events: number; requests: number; confirmed: number; conversion: number | null };
  money: { bookingValue: number; ticketSales: number; commission: number; ticketFees: number; otherRevenue: number; providerEarnings: number; organiserEarnings: number; refunds: number; avgTransaction: number | null; transactions: number };
  growth: { newCustomers: number; repeatRate: number | null; customersWithBookings: number; activation: number | null; newProviders: number; checkoutConversion: number | null; sellThrough: number | null };
  monthly: { month: string; bookingValue: number; ticketSales: number; revenue: number; newCustomers: number }[];
};

export async function platformAnalytics(period: Period, samples: boolean): Promise<PlatformAnalytics> {
  const days = DAYS[period];
  return asService(async (c) => {
    const p = [days, samples];
    // $1 = days (null = all time), $2 = include samples
    const since = "($1::int is null or %s >= now() - make_interval(days => $1::int))";
    const inPeriod = (col: string) => since.replace("%s", col);
    const demo = (alias: string) => `($2::boolean or not ${alias}.is_demo)`;
    const n = async (sql: string, params: unknown[] = p) => Number((await one<{ n: string | number | null }>(c, sql, params))?.n ?? 0);

    const customers = await n(`select count(*) as n from public.profiles pr
      where ${demo("pr")} and not exists (select 1 from public.memberships m where m.user_id = pr.id) and not exists (select 1 from public.platform_staff s where s.user_id = pr.id)
        and ($1::int is null or true)`);
    const newCustomers = await n(`select count(*) as n from public.profiles pr
      where ${demo("pr")} and ${inPeriod("pr.created_at")} and not exists (select 1 from public.memberships m where m.user_id = pr.id) and not exists (select 1 from public.platform_staff s where s.user_id = pr.id)`);
    const providers = await n(`select count(distinct o.id) as n from public.organisations o join public.organisation_capabilities oc on oc.organisation_id = o.id and oc.capability = 'vendor'
      join public.listings l on l.organisation_id = o.id and l.status = 'live' where ${demo("o")} and ($1::int is null or true)`);
    const verifiedProviders = await n(`select count(distinct o.id) as n from public.organisations o join public.vendor_profiles vp on vp.organisation_id = o.id
      join public.listings l on l.organisation_id = o.id and l.status = 'live' where ${demo("o")} and vp.verification_level in ('business', 'professional', 'track_record') and ($1::int is null or true)`);
    const allProviders = await n(`select count(*) as n from public.organisations o join public.organisation_capabilities oc on oc.organisation_id = o.id and oc.capability = 'vendor' where ${demo("o")} and ($1::int is null or true)`);
    const newProviders = await n(`select count(*) as n from public.organisations o join public.organisation_capabilities oc on oc.organisation_id = o.id and oc.capability = 'vendor' where ${demo("o")} and ${inPeriod("o.created_at")}`);
    const venues = await n(`select count(*) as n from public.listings l where ${demo("l")} and l.status = 'live' and l.category = any($3::text[]) and ($1::int is null or true)`, [...p, VENUE_CATEGORIES]);
    const events = await n(`select count(*) as n from public.public_events e where ${demo("e")} and e.status = 'published' and e.ends_at >= now() and ($1::int is null or true)`);
    const requests = await n(`select count(*) as n from public.enquiries q where ${demo("q")} and ${inPeriod("q.created_at")}`);
    const confirmedRows = await one<{ n: string; value: string }>(c, `select count(*) as n, coalesce(sum(b.total), 0) as value from public.bookings b
      where ${demo("b")} and ${inPeriod("b.accepted_at")} and b.currency = 'KES' and b.status not in ('pending_payment', 'cancelled_by_customer', 'cancelled_by_vendor')`, p);
    const confirmed = Number(confirmedRows?.n ?? 0);
    const tickets = await one<{ n: string; value: string }>(c, `select count(*) as n, coalesce(sum(o.total), 0) as value from public.ticket_orders o
      where ${demo("o")} and ${inPeriod("o.paid_at")} and o.currency = 'KES' and o.status in ('paid', 'fulfilled', 'partially_refunded') and o.total > 0`, p);
    const ordersCreated = await n(`select count(*) as n from public.ticket_orders o where ${demo("o")} and ${inPeriod("o.created_at")} and o.total > 0`);
    const ordersPaid = await n(`select count(*) as n from public.ticket_orders o where ${demo("o")} and ${inPeriod("o.created_at")} and o.total > 0 and o.paid_at is not null`);

    // Ledger: revenue and earnings, net of reversals, by posting date. Ledger rows carry no sample flag:
    // with samples excluded, entries for sample organisations are left out.
    const ledger = await many<{ account: string; net: string }>(c, `select e.account, sum(e.credit - e.debit) as net
        from public.ledger_entries e join public.ledger_journals j on j.id = e.journal_id
        left join public.organisations o on o.id = e.organisation_id
       where e.currency = 'KES' and ${inPeriod("j.posted_at")} and ($2::boolean or o.id is null or not o.is_demo)
         and (e.account like 'platform_revenue:%' or (e.account in ('vendor_payable', 'organiser_payable') and j.posting_kind <> 'sent'))
       group by e.account`, p);
    const acct = (a: string) => Number(ledger.find((r) => r.account === a)?.net ?? 0);
    const refunds = await n(`select coalesce(sum(r.amount), 0) as n from public.refunds r
        left join public.bookings b on b.id = r.booking_id left join public.ticket_orders o on o.id = r.ticket_order_id
       where r.currency = 'KES' and r.status = 'succeeded' and ${inPeriod("r.created_at")} and ($2::boolean or not coalesce(b.is_demo, o.is_demo, false))`);

    const repeat = await one<{ any: string; repeat: string }>(c, `select count(*) as any, count(*) filter (where k > 1) as repeat from (
        select b.customer_id, count(*) k from public.bookings b where ${demo("b")} and b.status not in ('pending_payment', 'cancelled_by_customer', 'cancelled_by_vendor')
        group by b.customer_id) t where ($1::int is null or true)`, p);
    const sell = await one<{ sold: string; cap: string }>(c, `select coalesce(sum(t.sold), 0) as sold, coalesce(sum(t.capacity), 0) as cap from public.ticket_types t
        join public.public_events e on e.id = t.event_id where ${demo("e")} and e.status in ('published', 'ended') and ${inPeriod("e.starts_at")}`, p);

    const monthly = await many<{ month: string; booking_value: string; ticket_sales: string; revenue: string; new_customers: string }>(c, `
      with m as (select generate_series(date_trunc('month', now()) - interval '11 months', date_trunc('month', now()), interval '1 month') as m)
      select to_char(m.m, 'YYYY-MM') as month,
        (select coalesce(sum(b.total), 0) from public.bookings b where ${demo("b")} and b.currency = 'KES' and date_trunc('month', b.accepted_at) = m.m
           and b.status not in ('pending_payment', 'cancelled_by_customer', 'cancelled_by_vendor')) as booking_value,
        (select coalesce(sum(o.total), 0) from public.ticket_orders o where ${demo("o")} and o.currency = 'KES' and date_trunc('month', o.paid_at) = m.m
           and o.status in ('paid', 'fulfilled', 'partially_refunded')) as ticket_sales,
        (select coalesce(sum(e.credit - e.debit), 0) from public.ledger_entries e join public.ledger_journals j on j.id = e.journal_id left join public.organisations og on og.id = e.organisation_id
           where e.currency = 'KES' and e.account like 'platform_revenue:%' and date_trunc('month', j.posted_at) = m.m and ($2::boolean or og.id is null or not og.is_demo)) as revenue,
        (select count(*) from public.profiles pr where ${demo("pr")} and date_trunc('month', pr.created_at) = m.m
           and not exists (select 1 from public.memberships mm where mm.user_id = pr.id) and not exists (select 1 from public.platform_staff s where s.user_id = pr.id)) as new_customers
      from m where ($1::int is null or true) order by m.m`, p);

    const bookingValue = Number(confirmedRows?.value ?? 0), ticketSales = Number(tickets?.value ?? 0), ticketCount = Number(tickets?.n ?? 0);
    const ratio = (a: number, b: number) => (b > 0 ? a / b : null);
    return {
      marketplace: { customers, providers, verifiedProviders, venues, events, requests, confirmed, conversion: ratio(confirmed, requests) },
      money: {
        bookingValue, ticketSales,
        commission: acct("platform_revenue:commission"), ticketFees: acct("platform_revenue:ticket_fees"),
        otherRevenue: acct("platform_revenue:subscriptions") + acct("platform_revenue:promotions"),
        providerEarnings: acct("vendor_payable"), organiserEarnings: acct("organiser_payable"), refunds,
        avgTransaction: ratio(bookingValue + ticketSales, confirmed + ticketCount), transactions: confirmed + ticketCount,
      },
      growth: {
        newCustomers, repeatRate: ratio(Number(repeat?.repeat ?? 0), Number(repeat?.any ?? 0)), customersWithBookings: Number(repeat?.any ?? 0),
        activation: ratio(providers, allProviders), newProviders, checkoutConversion: ratio(ordersPaid, ordersCreated),
        sellThrough: ratio(Number(sell?.sold ?? 0), Number(sell?.cap ?? 0)),
      },
      monthly: monthly.map((r) => ({ month: r.month, bookingValue: Number(r.booking_value), ticketSales: Number(r.ticket_sales), revenue: Number(r.revenue), newCustomers: Number(r.new_customers) })),
    };
  });
}

/** Tickets sold and money taken per day for one event (organiser view); paid sales only, not complimentary. */
export async function eventSalesByDay(eventId: string) {
  return asService((c) => many<{ day: string; tickets: string; revenue: string }>(c, `
    select to_char(o.paid_at at time zone e.timezone, 'YYYY-MM-DD') as day,
           (select count(*) from public.tickets t where t.order_id = any(array_agg(o.id))) as tickets, sum(o.face_total) as revenue
      from public.ticket_orders o join public.public_events e on e.id = o.event_id
     where o.event_id = $1 and o.paid_at is not null and o.status in ('paid', 'fulfilled', 'partially_refunded') and o.source = 'sale'
     group by 1 order by 1`, [eventId])).then((rows) => rows.map((r) => ({ day: r.day, tickets: Number(r.tickets), revenue: Number(r.revenue) })));
}
