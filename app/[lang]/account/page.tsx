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
import { pageT } from "@/lib/app-i18n";

export const metadata = { title: "My account" };

export default async function AccountHome({ params, searchParams }: PageProps<"/[lang]/account">) {
  const v = await requireViewer("/account");
  const T = await pageT(params);
  const L = T.L;
  const sp = await searchParams;
  const [projects, bookings, tickets, invites] = await Promise.all([listProjects(v.id), customerBookings(v.id), myTickets(v.id), pendingInvites(v.id)]);
  const upcomingTickets = tickets.filter((t) => new Date(t.starts_at) > new Date() && (t.status === "valid" || t.status === "checked_in"));
  const due = bookings.filter((b) => b.status === "pending_payment");
  return (
    <PortalShell T={T} eyebrow={T("My account")} title={T("Hello, {name}", { name: v.name.split(/[ @]/)[0]! })} subtitle={v.email} nav={accountNav("/account", v, T)}
      actions={<form action={signOut}><Submit variant="secondary">{T("Sign out")}</Submit></form>}>
      <Flash sp={sp} T={T} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label={T("Events you're planning")} value={projects.length} />
        <Stat label={T("Bookings")} value={bookings.length} hint={due.length ? T("{n} awaiting deposit", { n: due.length }) : undefined} />
        <Stat label={T("Upcoming tickets")} value={upcomingTickets.length} />
      </div>

      {invites.length > 0 && (
        <Card title={T("Invitations")} className="mt-6">
          <ul className="space-y-3">
            {invites.map((i) => (
              <li key={i.project_id} className="flex flex-wrap items-center justify-between gap-3">
                <span>{T("You've been invited to help plan")} <strong>{i.title}</strong> ({T("{access} access", { access: T(i.permission) })}).</span>
                <form action={acceptInviteAction}><input type="hidden" name="project" value={i.project_id} /><Submit>{T("Join")}</Submit></form>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card title={T("Your events")} className="mt-6" action={<ButtonLink href="/account/events/new" size="sm">{T("Plan an event")}</ButtonLink>}>
        {projects.length === 0 ? (
          <p className="text-ink-2">{T("Nothing planned yet. Create a workspace for a wedding, birthday, conference or any celebration — it comes with a checklist, budget tracker, guest list and quote comparison.")}</p>
        ) : (
          <ul className="divide-y divide-line">
            {projects.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <Link href={`/account/events/${p.id}`} className="font-bold text-navy hover:underline">{p.title}<SampleTag show={p.is_demo} T={T} /></Link>
                <span className="text-sm text-ink-2">{T(p.occasion.replace(/-/g, " "))} · {p.city ?? T("City not set")} · {p.event_date ? dateOnly(p.event_date, T.locale) : T("Date not set")}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title={T("Recent bookings")} action={<Link href="/account/bookings" className="text-sm font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">{T("All bookings")}</Link>}>
          {bookings.length === 0 ? <p className="text-ink-2">{T("Bookings appear here once you accept a quotation.")}</p> : (
            <ul className="divide-y divide-line">
              {bookings.slice(0, 5).map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 py-2.5">
                  <Link href={`/account/bookings/${b.id}`} className="font-bold text-navy hover:underline">{b.vendor}</Link>
                  <span className="flex items-center gap-2 text-sm">{money(b.total, b.currency)} <Status value={b.status} T={T} /></span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title={T("Upcoming tickets")} action={<Link href="/account/tickets" className="text-sm font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">{T("All tickets")}</Link>}>
          {upcomingTickets.length === 0 ? <p className="text-ink-2">{T("No upcoming tickets.")} <Link href={L("/events")} className="font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">{T("Find an event")}</Link></p> : (
            <ul className="divide-y divide-line">
              {upcomingTickets.slice(0, 5).map((t) => (
                <li key={t.id} className="py-2.5"><span className="font-bold text-navy">{t.event_title}</span><br /><span className="text-sm text-ink-2">{dateTime(t.starts_at, undefined, T.locale)} · {t.type_name}</span></li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </PortalShell>
  );
}
