import Link from "next/link";
import { acceptInviteAction } from "@/lib/actions/account";
import { signOut } from "@/lib/actions/auth";
import { customerBookings, listProjects, pendingInvites } from "@/lib/server/bookings";
import { myTickets } from "@/lib/server/ticketing";
import { requireViewer } from "@/lib/server/session";
import { accountNav } from "@/components/app/nav";
import { Card, dateOnly, dateTime, Flash, money, PortalShell, SampleTag, Stat, Status } from "@/components/app/ui";
import { Submit } from "@/components/app/client";
import { ButtonLink } from "@/components/ui";

export const metadata = { title: "My account" };

export default async function AccountHome({ searchParams }: PageProps<"/[lang]/account">) {
  const v = await requireViewer("/account");
  const sp = await searchParams;
  const [projects, bookings, tickets, invites] = await Promise.all([listProjects(v.id), customerBookings(v.id), myTickets(v.id), pendingInvites(v.id)]);
  const upcomingTickets = tickets.filter((t) => new Date(t.starts_at) > new Date() && (t.status === "valid" || t.status === "checked_in"));
  const due = bookings.filter((b) => b.status === "pending_payment");
  return (
    <PortalShell eyebrow="My account" title={`Hello, ${v.name.split(/[ @]/)[0]}`} subtitle={v.email} nav={accountNav("/account", v)}
      actions={<form action={signOut}><Submit variant="secondary">Sign out</Submit></form>}>
      <Flash sp={sp} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Events you're planning" value={projects.length} />
        <Stat label="Bookings" value={bookings.length} hint={due.length ? `${due.length} awaiting deposit` : undefined} />
        <Stat label="Upcoming tickets" value={upcomingTickets.length} />
      </div>

      {invites.length > 0 && (
        <Card title="Invitations" className="mt-6">
          <ul className="space-y-3">
            {invites.map((i) => (
              <li key={i.project_id} className="flex flex-wrap items-center justify-between gap-3">
                <span>You've been invited to help plan <strong>{i.title}</strong> ({i.permission} access).</span>
                <form action={acceptInviteAction}><input type="hidden" name="project" value={i.project_id} /><Submit>Join</Submit></form>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card title="Your events" className="mt-6" action={<ButtonLink href="/account/events/new" size="sm">Plan an event</ButtonLink>}>
        {projects.length === 0 ? (
          <p className="text-ink-2">Nothing planned yet. Create a workspace for a wedding, birthday, conference or any celebration — it comes with a checklist, budget tracker, guest list and quote comparison.</p>
        ) : (
          <ul className="divide-y divide-line">
            {projects.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <Link href={`/account/events/${p.id}`} className="font-bold text-navy hover:underline">{p.title}<SampleTag show={p.is_demo} /></Link>
                <span className="text-sm text-ink-2">{p.occasion.replace(/-/g, " ")} · {p.city ?? "City not set"} · {p.event_date ? dateOnly(p.event_date) : "Date not set"}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Recent bookings" action={<Link href="/account/bookings" className="text-sm font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">All bookings</Link>}>
          {bookings.length === 0 ? <p className="text-ink-2">Bookings appear here once you accept a quotation.</p> : (
            <ul className="divide-y divide-line">
              {bookings.slice(0, 5).map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 py-2.5">
                  <Link href={`/account/bookings/${b.id}`} className="font-bold text-navy hover:underline">{b.vendor}</Link>
                  <span className="flex items-center gap-2 text-sm">{money(b.total, b.currency)} <Status value={b.status} /></span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Upcoming tickets" action={<Link href="/account/tickets" className="text-sm font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">All tickets</Link>}>
          {upcomingTickets.length === 0 ? <p className="text-ink-2">No upcoming tickets. <Link href="/events" className="font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">Find an event</Link></p> : (
            <ul className="divide-y divide-line">
              {upcomingTickets.slice(0, 5).map((t) => (
                <li key={t.id} className="py-2.5"><span className="font-bold text-navy">{t.event_title}</span><br /><span className="text-sm text-ink-2">{dateTime(t.starts_at)} · {t.type_name}</span></li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </PortalShell>
  );
}
