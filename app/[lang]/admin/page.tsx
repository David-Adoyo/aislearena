import Link from "next/link";
import { overview } from "@/lib/server/admin";
import { AdminPage } from "@/components/app/admin-shell";
import { Card, Stat } from "@/components/app/ui";

export default async function AdminHome({ searchParams }: PageProps<"/[lang]/admin">) {
  return (
    <AdminPage path="/admin" title="Operations overview" sp={await searchParams}>
      {async () => {
        const o = await overview();
        const queues: [string, number, string][] = [["Verification", o.verification, "/admin/verification"], ["Event review", o.eventReview, "/admin/events"], ["Payouts to approve", o.payouts, "/admin/payouts"],
          ["Refunds", o.refunds, "/admin/refunds"], ["Open disputes", o.disputes, "/admin/disputes"], ["Reports", o.reports, "/admin/reports"], ["Reconciliation exceptions", o.recon, "/admin/reconciliation"]];
        const rate = o.completedBookings ? Math.round((o.undisputedCompleted / o.completedBookings) * 100) : null;
        return (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-4">
              <Stat label="Undisputed completion rate" value={rate === null ? "—" : `${rate}%`} hint={`${o.completedBookings} completed bookings`} />
              <Stat label="Tickets issued" value={o.ticketsIssued} hint={`${o.checkedIn} checked in`} />
              <Stat label="Accounts" value={o.users} />
              <Stat label="Organisations" value={o.orgs} />
            </div>
            <Card title="Queues">
              <ul className="grid gap-3 sm:grid-cols-2">{queues.map(([l, n, href]) => (
                <li key={href}><Link href={href} className="flex items-center justify-between rounded-xl bg-champagne/60 px-4 py-3 font-bold text-navy hover:bg-champagne">{l}<span className={n ? "rounded-md bg-burgundy px-2 text-white" : "text-ink-3"}>{n}</span></Link></li>
              ))}</ul>
            </Card>
          </div>
        );
      }}
    </AdminPage>
  );
}
