import { bookingAction, payBookingAction } from "@/lib/actions/account";
import type { bookingDetail } from "@/lib/server/bookings";
import { mpesaViaPaystack, newIdempotencyKey, providerFor } from "@/lib/server/payments";
import { policyDescriptions, quoteRefund } from "@/modules/refunds/calculator";
import { Card, dateOnly, dateTime, Field, Input, money, Select, Status, Table, Td, Textarea } from "./ui";
import { Submit } from "./client";
import { EN, type T as Tr } from "@/lib/app-i18n";

type Detail = NonNullable<Awaited<ReturnType<typeof bookingDetail>>>;

function Op({ booking, op, path, children }: { booking: string; op: string; path: string; children: React.ReactNode }) {
  return (
    <form action={bookingAction} className="space-y-3">
      <input type="hidden" name="booking" value={booking} /><input type="hidden" name="op" value={op} /><input type="hidden" name="return" value={path} />
      {children}
    </form>
  );
}

export function BookingView({ d, path, T = EN }: { d: Detail; path: string; T?: Tr }) {
  const lc = T.locale;
  const b = d.booking;
  const active = ["pending_payment", "confirmed", "in_service"].includes(b.status);
  const customer = d.role === "customer";
  const mpesa = !!providerFor("mpesa");
  const card = !!providerFor("card");
  const preview = b.amount_paid > 0 && active ? quoteRefund({ paid: b.amount_paid, policy: b.policy_snapshot.cancellation_policy, eventDate: new Date(b.service_date ?? Date.now()), initiatedBy: customer ? "customer" : "vendor" }) : null;
  return (
    <div className="grid min-w-0 gap-6 lg:grid-cols-[1fr_340px] [&>*]:min-w-0">
      <div className="space-y-6">
        <Card title={T("Payment schedule")}>
          <Table T={T} head={[T("Instalment"), T("Due"), T("Amount"), ""]}>
            {d.schedule.map((s) => (
              <tr key={s.id}>
                <Td>{T(s.label)}</Td><Td>{dateOnly(s.due_date, lc)}</Td><Td>{money(s.amount, b.currency)}</Td>
                <Td>
                  {s.paid_at ? <Status value="paid" T={T} /> : customer && active ? (
                    <form action={payBookingAction} className="flex flex-wrap items-end gap-2">
                      <input type="hidden" name="booking" value={b.id} /><input type="hidden" name="item" value={s.id} /><input type="hidden" name="key" value={newIdempotencyKey()} />
                      <Select name="method" aria-label={T("Payment method")} className="!h-9 !py-0" disabled={!mpesa && !card}>
                        {mpesa && <option value="mpesa">M-Pesa</option>}{card && <option value="card">{T("Card")}</option>}
                      </Select>
                      {mpesa && !mpesaViaPaystack() && <Input name="phone" aria-label={T("M-Pesa phone number")} placeholder="07XX XXX XXX" inputMode="tel" className="!h-9 w-36" />}
                      {mpesa || card ? <Submit className="!h-9">{T("Pay {amount}", { amount: money(s.amount, b.currency) })}</Submit> : <span className="text-xs text-ink-3">{T("Payments are not configured on this deployment.")}</span>}
                    </form>
                  ) : <Status value="unpaid" T={T} />}
                </Td>
              </tr>
            ))}
          </Table>
          <p className="mt-3 text-xs text-ink-3">{T("Payments are held by Aisle & Arena and released to the professional as the service is delivered.")}</p>
        </Card>

        {d.refunds.length > 0 && (
          <Card title={T("Refunds")}>
            <Table T={T} head={[T("Amount"), T("Status"), T("Reason")]}>{d.refunds.map((r) => <tr key={r.id}><Td>{money(r.amount, b.currency)}</Td><Td><Status value={r.status} T={T} /></Td><Td>{r.reason}</Td></tr>)}</Table>
          </Card>
        )}

        {customer && (b.status === "confirmed" || b.status === "in_service") && b.vendor_marked_delivered_at && !b.customer_confirmed_at && (
          <Card title={T("Did everything go to plan?")}>
            <p className="mb-3 text-sm text-ink-2">{T("{vendor} marked this booking as delivered on {date}. Confirm to complete the booking, or open a dispute if something went wrong.", { vendor: b.vendor, date: dateTime(b.vendor_marked_delivered_at, undefined, lc) })}</p>
            <Op booking={b.id} op="confirm" path={path}><Submit>{T("Confirm completion")}</Submit></Op>
          </Card>
        )}
        {!customer && (b.status === "confirmed" || b.status === "in_service") && !b.vendor_marked_delivered_at && (
          <Card title="Delivered the service?">
            <Op booking={b.id} op="delivered" path={path}><p className="text-sm text-ink-2">Mark as delivered once you've completed the work. The customer is asked to confirm; otherwise it completes automatically after the review window.</p><Submit>Mark as delivered</Submit></Op>
          </Card>
        )}

        {customer && b.status === "completed" && !d.review && (
          <Card title={T("Leave a review")}>
            <Op booking={b.id} op="review" path={path}>
              <Field label={T("Rating")}><Select name="rating" defaultValue="5">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)} ({n})</option>)}</Select></Field>
              <Field label={T("Title")}><Input name="title" maxLength={120} required /></Field>
              <Field label={T("Your review")} hint={T("Only verified customers can review — that's why our reviews can be trusted.")}><Textarea name="body" required minLength={20} maxLength={4000} /></Field>
              <Submit>{T("Publish review")}</Submit>
            </Op>
          </Card>
        )}

        {d.history.length > 0 && (
          <Card title={T("History")}>
            <ol className="space-y-1 text-sm">{d.history.map((h, i) => <li key={i} className="flex justify-between gap-3"><span>{h.from_status ? `${T.status(h.from_status)} → ` : ""}<strong>{T.status(h.to_status)}</strong></span><span className="text-ink-3">{dateTime(h.at, undefined, lc)}</span></li>)}</ol>
          </Card>
        )}
      </div>

      <aside className="space-y-4">
        <Card title={T("Summary")}>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-ink-3">{T("Status")}</dt><dd><Status value={b.status} T={T} /></dd></div>
            <div className="flex justify-between gap-3"><dt className="text-ink-3">{T("Payment")}</dt><dd><Status value={b.payment_state} T={T} /></dd></div>
            <div className="flex justify-between gap-3"><dt className="text-ink-3">{customer ? T("Professional") : T("Event")}</dt><dd className="font-bold">{customer ? b.vendor : b.project_title}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-ink-3">{T("Service date")}</dt><dd>{b.service_date ? dateOnly(b.service_date, lc) : "—"}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-ink-3">{T("Total")}</dt><dd className="font-bold">{money(b.total, b.currency)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-ink-3">{T("Paid")}</dt><dd>{money(b.amount_paid, b.currency)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-ink-3">{T("Cancellation")}</dt><dd className="capitalize">{T(b.policy_snapshot.cancellation_policy)}</dd></div>
            {b.etims_invoice_number && <div className="flex justify-between gap-3"><dt className="text-ink-3">eTIMS invoice</dt><dd>{b.etims_invoice_number}</dd></div>}
          </dl>
          <p className="mt-3 text-xs text-ink-3">{T(policyDescriptions[b.policy_snapshot.cancellation_policy as keyof typeof policyDescriptions])}</p>
        </Card>

        {!customer && (
          <Card title="eTIMS invoice number">
            <Op booking={b.id} op="etims" path={path}>
              <Field label="KRA eTIMS number" hint="Record the invoice you issued through eTIMS."><Input name="etims" defaultValue={b.etims_invoice_number ?? ""} maxLength={60} /></Field>
              <Submit variant="secondary">Save</Submit>
            </Op>
          </Card>
        )}

        {d.dispute ? (
          <Card title={T("Dispute")}><p className="text-sm"><Status value={d.dispute.status} T={T} /> {d.dispute.reason}</p></Card>
        ) : customer && (active || b.status === "completed") && (
          <Card title={T("Something wrong?")}>
            <Op booking={b.id} op="dispute" path={path}>
              <Field label={T("What happened?")}><Textarea name="reason" required minLength={10} maxLength={2000} rows={3} /></Field>
              <Submit variant="secondary" confirm={T("Open a dispute? Our team will contact both sides.")}>{T("Open dispute")}</Submit>
            </Op>
          </Card>
        )}

        {active && (
          <Card title={T("Cancel booking")}>
            <Op booking={b.id} op="cancel" path={path}>
              {preview ? <p className="text-sm text-ink-2">{T("If you cancel now:")} <strong>{money(preview.refundable, b.currency)}</strong> {T("refundable.")} {T.message(preview.reason)}</p> : <p className="text-sm text-ink-2">{T("Nothing has been paid yet, so cancelling costs nothing.")}</p>}
              <Field label={T("Reason")}><Input name="reason" maxLength={300} /></Field>
              <label className="flex gap-2 text-sm"><input type="checkbox" name="agree" required className="mt-1" /> {T("I understand the cancellation terms.")}</label>
              <Submit variant="danger" confirm={T("Cancel this booking?")}>{T("Cancel booking")}</Submit>
            </Op>
          </Card>
        )}
      </aside>
    </div>
  );
}
