import Link from "next/link";
import { customerBookings } from "@/lib/server/bookings";
import { requireViewer } from "@/lib/server/session";
import { accountNav } from "@/components/app/nav";
import { Card, dateOnly, Flash, money, PortalShell, SampleTag, Status, Table, Td } from "@/components/app/ui";

export const metadata = { title: "My bookings" };

export default async function Bookings({ searchParams }: PageProps<"/[lang]/account/bookings">) {
  const v = await requireViewer("/account/bookings");
  const rows = await customerBookings(v.id);
  return (
    <PortalShell eyebrow="My account" title="Bookings" nav={accountNav("/account/bookings", v)}>
      <Flash sp={await searchParams} />
      <Card>
        <Table head={["Reference", "Professional", "Event", "Date", "Total", "Paid", "Status"]} empty="No bookings yet. Accept a quotation to book a professional.">
          {rows.map((b) => (
            <tr key={b.id}>
              <Td><Link href={`/account/bookings/${b.id}`} className="font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">{b.reference}</Link><SampleTag show={b.is_demo} /></Td>
              <Td>{b.vendor}</Td><Td>{b.project_title}</Td><Td>{b.service_date ? dateOnly(b.service_date) : "—"}</Td>
              <Td>{money(b.total, b.currency)}</Td><Td>{money(b.amount_paid, b.currency)}</Td><Td><Status value={b.status} /> <Status value={b.payment_state} /></Td>
            </tr>
          ))}
        </Table>
      </Card>
    </PortalShell>
  );
}
