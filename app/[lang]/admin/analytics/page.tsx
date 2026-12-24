import Link from "next/link";
import { AdminPage } from "@/components/app/admin-shell";
import { Card, money, Notice, Stat } from "@/components/app/ui";
import { BarChart } from "@/components/app/bar-chart";
import { PERIODS, platformAnalytics, type Period } from "@/lib/server/analytics";
import { cn } from "@/lib/cn";

export const metadata = { title: "Analytics" };

const pct = (v: number | null) => (v === null ? "—" : v > 0 && v < 0.001 ? "under 0.1%" : `${Math.round(v * 1000) / 10}%`);
const kes = (v: number) => money(v, "KES");

export default async function Analytics({ searchParams }: PageProps<"/[lang]/admin/analytics">) {
  const sp = await searchParams;
  const period: Period = PERIODS.some((p) => p.key === sp.period) ? (sp.period as Period) : "30d";
  const canSample = process.env.APP_ENVIRONMENT !== "production";
  const samples = canSample && sp.samples === "1";
  const href = (q: { period?: Period; samples?: boolean }) => {
    const u = new URLSearchParams({ period: q.period ?? period });
    if (q.samples ?? samples) u.set("samples", "1");
    return `/admin/analytics?${u}`;
  };
  return (
    <AdminPage path="/admin/analytics" title="Analytics" roles={["operations", "finance"]} sp={sp}
      subtitle="Marketplace, money and growth at a glance. Money is in Kenyan shillings; platform revenue is fees only, never the value of what was sold.">
      {async () => {
        const a = await platformAnalytics(period, samples);
        const months = a.monthly.map((m) => {
          const d = new Date(`${m.month}-01T00:00:00Z`);
          return { m, label: new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(d), short: new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" }).format(d) };
        });
        const series = (k: "bookingValue" | "ticketSales" | "revenue" | "newCustomers") => months.map(({ m, label, short }) => ({ label, short, value: m[k] }));
        const revenue = a.money.commission + a.money.ticketFees + a.money.otherRevenue;
        return (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <nav aria-label="Period" className="flex flex-wrap gap-2">
                {PERIODS.map((p) => (
                  <Link key={p.key} href={href({ period: p.key })} aria-current={p.key === period ? "page" : undefined}
                    className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold", p.key === period ? "border-navy bg-navy text-white" : "border-navy text-navy hover:bg-navy/5")}>{p.label}</Link>
                ))}
              </nav>
              {canSample && (
                <Link href={href({ samples: !samples })} className="text-sm font-semibold text-navy underline decoration-apricot underline-offset-4">
                  {samples ? "Hide sample data" : "Include sample data"}
                </Link>
              )}
            </div>
            {samples && <Notice tone="warning">Sample data is included. These figures are not real activity.</Notice>}

            <section aria-labelledby="mk" className="space-y-4">
              <h2 id="mk" className="display text-2xl">Marketplace</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Stat label="Registered customers" value={a.marketplace.customers.toLocaleString("en-GB")} hint="All time" />
                <Stat label="Active providers" value={a.marketplace.providers.toLocaleString("en-GB")} hint={`${a.marketplace.verifiedProviders} verified · with a live listing`} />
                <Stat label="Published venues" value={a.marketplace.venues.toLocaleString("en-GB")} hint="Live venue listings" />
                <Stat label="Upcoming published events" value={a.marketplace.events.toLocaleString("en-GB")} />
                <Stat label="Booking requests" value={a.marketplace.requests.toLocaleString("en-GB")} hint="Enquiries sent in this period" />
                <Stat label="Confirmed bookings" value={a.marketplace.confirmed.toLocaleString("en-GB")} hint="Accepted and not cancelled" />
                <Stat label="Booking conversion" value={pct(a.marketplace.conversion)} hint="Confirmed bookings ÷ requests" />
              </div>
            </section>

            <section aria-labelledby="fin" className="space-y-4">
              <h2 id="fin" className="display text-2xl">Money</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Stat label="Gross booking value" value={kes(a.money.bookingValue)} hint="Confirmed bookings" />
                <Stat label="Ticket sales" value={kes(a.money.ticketSales)} hint="Paid orders, fees included" />
                <Stat label="Platform revenue" value={kes(revenue)} hint={`Commission ${kes(a.money.commission)} · ticket fees ${kes(a.money.ticketFees)}${a.money.otherRevenue ? ` · plans and promotions ${kes(a.money.otherRevenue)}` : ""}`} />
                <Stat label="Average transaction" value={a.money.avgTransaction === null ? "—" : kes(Math.round(a.money.avgTransaction))} hint={`${a.money.transactions} bookings and paid orders`} />
                <Stat label="Provider earnings" value={kes(a.money.providerEarnings)} hint="Released to service providers (ledger)" />
                <Stat label="Organiser earnings" value={kes(a.money.organiserEarnings)} hint="Owed to organisers from ticket sales (ledger)" />
                <Stat label="Refunds paid" value={kes(a.money.refunds)} />
              </div>
            </section>

            <section aria-labelledby="gr" className="space-y-4">
              <h2 id="gr" className="display text-2xl">Growth</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Stat label="New customers" value={a.growth.newCustomers.toLocaleString("en-GB")} hint="Signed up in this period" />
                <Stat label="Repeat bookings" value={pct(a.growth.repeatRate)} hint={`Customers with 2+ bookings, of ${a.growth.customersWithBookings} who booked`} />
                <Stat label="Provider activation" value={pct(a.growth.activation)} hint={`Businesses with a live listing · ${a.growth.newProviders} joined in this period`} />
                <Stat label="Checkout conversion" value={pct(a.growth.checkoutConversion)} hint="Paid ticket orders ÷ orders started" />
                <Stat label="Event sell-through" value={pct(a.growth.sellThrough)} hint="Tickets sold ÷ capacity, events in this period" />
              </div>
            </section>

            <section aria-labelledby="tr" className="space-y-4">
              <h2 id="tr" className="display text-2xl">Last 12 months</h2>
              <div className="grid gap-6 lg:grid-cols-2">
                <Card><BarChart title="Gross booking value" data={series("bookingValue")} format="kes" /></Card>
                <Card><BarChart title="Ticket sales" data={series("ticketSales")} format="kes" /></Card>
                <Card><BarChart title="Platform revenue" data={series("revenue")} format="kes" /></Card>
                <Card><BarChart title="New customers" data={series("newCustomers")} format="count" /></Card>
              </div>
            </section>
          </div>
        );
      }}
    </AdminPage>
  );
}
