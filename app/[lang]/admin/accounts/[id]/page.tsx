import Link from "next/link";
import { notFound } from "next/navigation";
import { accountMemberships, getAccount, listBookings, listTicketOrders } from "@/lib/server/admin-directory";
import { AdminPage } from "@/components/app/admin-shell";
import { BookingsTable, DIRECTORY_ROLES, directoryLink, OrdersTable } from "@/components/app/admin-directory";
import { Card, dateOnly, SampleTag, Stat, Table, Td } from "@/components/app/ui";

export default async function Account({ params, searchParams }: PageProps<"/[lang]/admin/accounts/[id]">) {
  const { id } = await params;
  const a = await getAccount(id);
  if (!a) notFound();
  return (
    <AdminPage path={`/admin/accounts/${id}`} title={a.email ?? a.phone ?? "Account"} roles={DIRECTORY_ROLES} sp={await searchParams}
      subtitle={<>{a.name || "No display name"} · joined {dateOnly(a.created_at)}<SampleTag show={a.is_demo} /></>}>
      {async () => {
        const [orgs, bookings, orders] = await Promise.all([accountMemberships(a.id), listBookings(undefined, { customerId: a.id }), listTicketOrders(undefined, { buyerId: a.id })]);
        return (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-4">
              <Stat label="Phone" value={a.phone ?? "—"} />
              <Stat label="Staff role" value={a.staff_role?.replace(/_/g, " ") ?? "—"} />
              <Stat label="Two-step verification" value={a.mfa ? "On" : "Off"} />
              <Stat label="Organisations" value={orgs.length} />
            </div>
            <Card title="Organisations">
              <Table head={["Organisation", "Role", "Type"]} empty="Not a member of any business or organiser.">
                {orgs.map((o) => <tr key={o.org_id}><Td><Link href={`/admin/organisations/${o.org_id}`} className={directoryLink}>{o.name}</Link></Td><Td>{o.role}</Td><Td>{o.capabilities}</Td></tr>)}
              </Table>
            </Card>
            <Card title={`Bookings as a customer (${bookings.length})`}><BookingsTable rows={bookings} /></Card>
            <Card title={`Ticket orders (${orders.length})`}><OrdersTable rows={orders} /></Card>
          </div>
        );
      }}
    </AdminPage>
  );
}
