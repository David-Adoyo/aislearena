import Link from "next/link";
import type { ReactNode } from "react";
import { acceptQuoteAction, postMessageAction, withdrawEnquiryAction } from "@/lib/actions/account";
import type { enquiryDetail } from "@/lib/server/bookings";
import { policyDescriptions } from "@/modules/refunds/calculator";
import { Card, dateOnly, dateTime, Field, money, Status, Textarea } from "./ui";
import { Submit } from "./client";
import { cn } from "@/lib/cn";
import { EN, type T as Tr } from "@/lib/app-i18n";

type Detail = NonNullable<Awaited<ReturnType<typeof enquiryDetail>>>;

export function EnquiryView({ d, path, vendorTools, T = EN }: { d: Detail; path: string; vendorTools?: ReactNode; T?: Tr }) {
  const lc = T.locale;
  const e = d.enquiry;
  const open = !e.status.startsWith("closed");
  const latest = d.quotes.find((q) => q.status === "sent");
  return (
    <div className="grid min-w-0 gap-6 lg:grid-cols-[1fr_340px] [&>*]:min-w-0">
      <div className="space-y-6">
        {d.quotes.map((q) => (
          <Card key={q.version_id} title={<span className="flex items-center gap-3">{T("Quotation · version {v}", { v: q.version })} <Status value={q.status} T={T} /></span>}>
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs uppercase text-ink-3"><th className="py-1">{T("Item")}</th><th className="py-1 text-right">{T("Qty")}</th><th className="py-1 text-right">{T("Unit")}</th><th className="py-1 text-right">{T("Total")}</th></tr></thead>
              <tbody className="divide-y divide-line">
                {q.items.map((i, n) => <tr key={n}><td className="py-2">{i.description}</td><td className="py-2 text-right">{i.quantity}</td><td className="py-2 text-right">{money(i.unit_price, q.currency)}</td><td className="py-2 text-right">{money(i.line_total, q.currency)}</td></tr>)}
              </tbody>
              <tfoot className="text-right">
                <tr><td colSpan={3} className="pt-3">{T("Subtotal")}</td><td className="pt-3">{money(q.subtotal, q.currency)}</td></tr>
                {q.discount > 0 && <tr><td colSpan={3}>{T("Discount")}</td><td>−{money(q.discount, q.currency)}</td></tr>}
                {q.tax_total > 0 && <tr><td colSpan={3}>{T("Tax")}</td><td>{money(q.tax_total, q.currency)}</td></tr>}
                <tr className="text-base font-semibold text-navy"><td colSpan={3} className="pt-1">{T("Total")}</td><td className="pt-1">{money(q.total, q.currency)}</td></tr>
              </tfoot>
            </table>
            <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-3">
              <div><dt className="text-ink-3">{T("Deposit to confirm")}</dt><dd className="font-bold">{q.deposit_pct}% · {money(Math.round((q.total * q.deposit_pct) / 100), q.currency)}</dd></div>
              <div><dt className="text-ink-3">{T("Cancellation")}</dt><dd className="font-bold capitalize">{T(q.cancellation_policy)}</dd></div>
              <div><dt className="text-ink-3">{T("Valid until")}</dt><dd className="font-bold">{dateOnly(q.valid_until, lc)}</dd></div>
            </dl>
            <p className="mt-3 text-xs text-ink-3">{T(policyDescriptions[q.cancellation_policy as keyof typeof policyDescriptions])}</p>
            {q.notes && <p className="mt-3 whitespace-pre-line text-sm text-ink-2">{q.notes}</p>}
            {d.role === "customer" && q.status === "sent" && latest?.version_id === q.version_id && (
              <form action={acceptQuoteAction} className="mt-5 space-y-3 rounded-xl bg-champagne/60 p-4">
                <input type="hidden" name="version" value={q.version_id} /><input type="hidden" name="return" value={path} />
                <label className="flex gap-2 text-sm"><input type="checkbox" name="agree" required className="mt-1" /> {T("I accept this quotation, its terms and the {policy} cancellation policy. My booking is confirmed once the deposit is paid.", { policy: T(q.cancellation_policy) })}</label>
                <Submit>{T("Accept & book")}</Submit>
              </form>
            )}
          </Card>
        ))}
        {vendorTools}
        <Card title={T("Messages")}>
          <ol className="space-y-3">
            <li className="rounded-xl bg-champagne/60 p-3 text-sm"><p className="mb-1 text-xs font-medium text-ink-3">{T("Original enquiry")}</p><p className="whitespace-pre-line">{e.message}</p></li>
            {d.messages.map((m) => (
              <li key={m.id} className={cn("max-w-[85%] rounded-xl p-3 text-sm", m.kind === "system" ? "mx-auto bg-transparent text-center text-xs text-ink-3" : m.mine ? "ml-auto bg-navy text-white" : "bg-white ring-1 ring-line")}>
                <p className="whitespace-pre-line">{m.body}</p>
                {m.kind !== "system" && <p className={cn("mt-1 text-[0.7rem]", m.mine ? "text-white/70" : "text-ink-3")}>{dateTime(m.created_at, undefined, lc)}</p>}
              </li>
            ))}
          </ol>
          {d.conversationId && open ? (
            <form action={postMessageAction} className="mt-4 space-y-3">
              <input type="hidden" name="conversation" value={d.conversationId} /><input type="hidden" name="return" value={path} />
              <Field label={T("Reply")}><Textarea name="body" required maxLength={5000} rows={3} /></Field>
              <Submit>{T("Send")}</Submit>
            </form>
          ) : <p className="mt-4 text-sm text-ink-3">{T("This conversation is closed.")}</p>}
        </Card>
      </div>
      <aside className="space-y-4">
        <Card title={T("Details")}>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-ink-3">{T("Status")}</dt><dd><Status value={e.status} T={T} /></dd></div>
            <div className="flex justify-between gap-3"><dt className="text-ink-3">{T("Professional")}</dt><dd className="font-bold">{d.role === "customer" ? <Link href={T.L(`/vendors/${e.vendor_slug}`)} className="text-navy">{e.vendor}</Link> : e.vendor}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-ink-3">{T("Occasion")}</dt><dd>{T(e.occasion.replace(/-/g, " "))}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-ink-3">{T("Date")}</dt><dd>{e.event_date ? dateOnly(e.event_date, lc) : T("Flexible")}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-ink-3">{T("Guests")}</dt><dd>{e.guest_count ?? "—"}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-ink-3">{T("Budget")}</dt><dd>{e.budget ? money(e.budget, e.currency) : "—"}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-ink-3">{T("City")}</dt><dd>{e.city ?? "—"}</dd></div>
          </dl>
        </Card>
        {d.booking && <Card title={T("Booked")}><Link href={d.role === "customer" ? `/account/bookings/${d.booking.id}` : `${path.split("/enquiries")[0]}/bookings`} className="font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">{T("Booking {ref}", { ref: d.booking.reference })}</Link></Card>}
        {d.role === "customer" && open && (
          <form action={withdrawEnquiryAction}>
            <input type="hidden" name="enquiry" value={e.id} /><input type="hidden" name="return" value={path} />
            <Submit variant="secondary" confirm={T("Withdraw this enquiry?")}>{T("Withdraw enquiry")}</Submit>
          </form>
        )}
        <p className="text-xs text-ink-3">{T("Keep conversations and payments on Aisle & Arena: deposits are protected and disputes can be resolved only when the booking was made here.")}</p>
      </aside>
    </div>
  );
}
