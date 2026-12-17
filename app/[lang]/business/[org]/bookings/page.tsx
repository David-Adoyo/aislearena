import Link from "next/link";
import { orgBookings } from "@/lib/server/bookings";
import { loadOrg } from "@/lib/server/portal";
import { businessNav } from "@/components/app/nav";
import { Card, dateOnly, Flash, money, PortalShell, SampleTag, Status, Table, Td } from "@/components/app/ui";

export const metadata = { title: "Bookings" };

export default async function VendorBookings({ params, searchParams }: PageProps<"/[lang]/business/[org]/bookings">) {
  const { org: slug } = await params;
  const { v, org } = await loadOrg(slug, "vendor", `/business/${slug}/bookings`);
  const rows = await orgBookings(v.id, org.id);
  return (
    <PortalShell eyebrow={org.name} title="Bookings" nav={businessNav(org.slug, `/business/${org.slug}/bookings`)}>
      <Flash sp={await searchParams} />
      <Card>
        <Table head={["Reference", "Service date", "Total", "Paid", "Payment", "Status"]} empty="No bookings yet.">
          {rows.map((b) => (
            <tr key={b.id}><Td><Link href={`/business/${org.slug}/bookings/${b.id}`} className="font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">{b.reference}</Link><SampleTag show={b.is_demo} /></Td><Td>{b.service_date ? dateOnly(b.service_date) : "—"}</Td>
              <Td>{money(b.total, b.currency)}</Td><Td>{money(b.amount_paid, b.currency)}</Td><Td><Status value={b.payment_state} /></Td><Td><Status value={b.status} /></Td></tr>
          ))}
        </Table>
      </Card>
    </PortalShell>
  );
}
