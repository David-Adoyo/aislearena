import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrganisation, listBookings, listTicketOrders, orgEventsForAdmin, orgMembers } from "@/lib/server/admin-directory";
import { AdminPage } from "@/components/app/admin-shell";
import { BookingsTable, DIRECTORY_ROLES, directoryLink, OrdersTable } from "@/components/app/admin-directory";
import { Card, dateOnly, money, SampleTag, Stat, Status, Table, Td } from "@/components/app/ui";

export default async function Organisation({ params, searchParams }: PageProps<"/[lang]/admin/organisations/[id]">) {
  const { id } = await params;
  const o = await getOrganisation(id);
  if (!o) notFound();
  const vendor = o.capabilities.includes("vendor"), organiser = o.capabilities.includes("organiser");
  return (
    <AdminPage path={`/admin/organisations/${id}`} title={o.name} roles={DIRECTORY_ROLES} sp={await searchParams}
      subtitle={<>{o.capabilities.replace("vendor", "service provider")} · {o.city ?? "—"} · joined {dateOnly(o.created_at)}<SampleTag show={o.is_demo} /></>}>
      {async () => {
        const [members, events, bookings, orders] = await Promise.all([orgMembers(o.id), orgEventsForAdmin(o.id), listBookings(undefined, { orgId: o.id }), listTicketOrders(undefined, { orgId: o.id })]);
        return (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-4">
              <Stat label="Verification" value={(o.verification ?? "—").replace(/_/g, " ")} />
              <Stat label="Balance owed to them" value={money(o.balance, o.currency)} />
              <Stat label="Bookings" value={o.bookings} />
              <Stat label="Events" value={o.events} />
            </div>
            {o.about && <Card title="About"><p className="whitespace-pre-line text-ink-2">{o.about}</p></Card>}
            <Card title="People">
              <Table head={["Account", "Name", "Role"]} empty="No members.">
                {members.map((m) => <tr key={m.user_id}><Td><Link href={`/admin/accounts/${m.user_id}`} className={directoryLink}>{m.email ?? m.user_id.slice(0, 8)}</Link></Td><Td>{m.name || "—"}</Td><Td>{m.role}</Td></tr>)}
              </Table>
            </Card>
            {(organiser || events.length > 0) && (
              <Card title="Events">
                <Table head={["Event", "Date", "Status", "Sold", "Gross ticket sales"]} empty="No events.">
                  {events.map((e) => <tr key={e.id}><Td><Link href={`/event/${e.slug}`} className={directoryLink}>{e.title}</Link></Td><Td>{dateOnly(e.starts_at)}</Td><Td><Status value={e.status} /></Td><Td>{e.sold}/{e.capacity}</Td><Td>{money(e.gross, e.currency)}</Td></tr>)}
                </Table>
              </Card>
            )}
            {(vendor || bookings.length > 0) && <Card title={`Bookings received (${bookings.length})`}><BookingsTable rows={bookings} /></Card>}
            {(organiser || orders.length > 0) && <Card title={`Ticket orders (${orders.length})`}><OrdersTable rows={orders} /></Card>}
          </div>
        );
      }}
    </AdminPage>
  );
}
