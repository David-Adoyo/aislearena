import Link from "next/link";
import { customerBookings } from "@/lib/server/bookings";
import { requireViewer } from "@/lib/server/session";
import { accountNav } from "@/components/app/nav";
import { Card, dateOnly, Flash, money, PortalShell, SampleTag, Status, Table, Td } from "@/components/app/ui";
import { pageT } from "@/lib/app-i18n";

export const metadata = { title: "My bookings" };

export default async function Bookings({ params, searchParams }: PageProps<"/[lang]/account/bookings">) {
  const v = await requireViewer("/account/bookings");
  const T = await pageT(params);
  const rows = await customerBookings(v.id);
  return (
    <PortalShell T={T} eyebrow={T("My account")} title={T("Bookings")} nav={accountNav("/account/bookings", v, T)}>
      <Flash sp={await searchParams} T={T} />
      <Card>
        <Table T={T} head={[T("Reference"), T("Professional"), T("Event"), T("Date"), T("Total"), T("Paid"), T("Status")]} empty={T("No bookings yet. Accept a quotation to book a professional.")}>
          {rows.map((b) => (
            <tr key={b.id}>
              <Td><Link href={`/account/bookings/${b.id}`} className="font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">{b.reference}</Link><SampleTag show={b.is_demo} T={T} /></Td>
              <Td>{b.vendor}</Td><Td>{b.project_title}</Td><Td>{b.service_date ? dateOnly(b.service_date, T.locale) : "—"}</Td>
              <Td>{money(b.total, b.currency)}</Td><Td>{money(b.amount_paid, b.currency)}</Td><Td><Status value={b.status} T={T} /> <Status value={b.payment_state} T={T} /></Td>
            </tr>
          ))}
        </Table>
      </Card>
    </PortalShell>
  );
}
