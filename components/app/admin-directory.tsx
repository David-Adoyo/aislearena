import Link from "next/link";
import type { BookingRow, OrderRow } from "@/lib/server/admin-directory";
import { dateOnly, money, SampleTag, Status, Table, Td } from "./ui";

export const DIRECTORY_ROLES = ["operations", "support"];
const link = "font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy";

export function SearchBox({ action, q, placeholder, extra }: { action: string; q?: string; placeholder: string; extra?: React.ReactNode }) {
  return (
    <form action={action} method="get" role="search" className="mb-5 flex flex-wrap items-end gap-3">
      <label className="block min-w-[14rem] flex-1 text-sm font-bold text-navy">Search
        <input name="q" defaultValue={q} placeholder={placeholder} className="mt-1.5 block w-full rounded-xl border-2 border-navy/15 bg-white px-3.5 py-2.5 text-[0.95rem] outline-none focus:border-navy" />
      </label>
      {extra}
      <button className="h-[46px] rounded-full bg-navy px-5 text-sm font-bold text-white hover:bg-navy-2">Search</button>
    </form>
  );
}

export function BookingsTable({ rows }: { rows: BookingRow[] }) {
  return (
    <Table head={["Reference", "Customer", "Business", "Service date", "Total", "Paid", "Status", "Payment"]} empty="No bookings.">
      {rows.map((b) => (
        <tr key={b.id}>
          <Td className="font-bold tabular-nums">{b.reference}</Td>
          <Td><Link href={`/admin/accounts/${b.customer_id}`} className={link}>{b.customer_email ?? "—"}</Link></Td>
          <Td><Link href={`/admin/organisations/${b.org_id}`} className={link}>{b.org_name}</Link></Td>
          <Td>{b.service_date ? dateOnly(b.service_date) : "—"}</Td>
          <Td>{money(b.total, b.currency)}</Td><Td>{money(b.amount_paid, b.currency)}</Td>
          <Td><Status value={b.status} /></Td><Td><Status value={b.payment_state} /></Td>
        </tr>
      ))}
    </Table>
  );
}

export function OrdersTable({ rows }: { rows: OrderRow[] }) {
  return (
    <Table head={["Reference", "Buyer", "Event", "Organiser", "Tickets", "Total", "Booking fee", "Status", "Placed"]} empty="No ticket orders.">
      {rows.map((o) => (
        <tr key={o.id}>
          <Td className="font-bold tabular-nums">{o.reference}<SampleTag show={o.is_demo} /></Td>
          <Td>{o.buyer_id ? <Link href={`/admin/accounts/${o.buyer_id}`} className={link}>{o.buyer_email}</Link> : <>{o.buyer_email} <span className="text-xs text-ink-3">(guest)</span></>}<span className="block text-xs text-ink-3">{o.buyer_name}</span></Td>
          <Td><Link href={`/event/${o.event_slug}`} className={link}>{o.event_title}</Link></Td>
          <Td><Link href={`/admin/organisations/${o.org_id}`} className={link}>{o.org_name}</Link></Td>
          <Td>{o.tickets}</Td><Td>{money(o.total, o.currency)}</Td><Td>{money(o.fee_total, o.currency)}</Td>
          <Td><Status value={o.status} /></Td><Td>{dateOnly(o.created_at)}</Td>
        </tr>
      ))}
    </Table>
  );
}

export { link as directoryLink };
