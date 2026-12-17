import { bookingAction, payBookingAction } from "@/lib/actions/account";
import type { bookingDetail } from "@/lib/server/bookings";
import { newIdempotencyKey, providerFor } from "@/lib/server/payments";
import { policyDescriptions, quoteRefund } from "@/modules/refunds/calculator";
import { Card, dateOnly, dateTime, Field, Input, money, Select, Status, Table, Td, Textarea } from "./ui";
import { Submit } from "./client";

type Detail = NonNullable<Awaited<ReturnType<typeof bookingDetail>>>;

function Op({ booking, op, path, children }: { booking: string; op: string; path: string; children: React.ReactNode }) {
  return (
    <form action={bookingAction} className="space-y-3">
      <input type="hidden" name="booking" value={booking} /><input type="hidden" name="op" value={op} /><input type="hidden" name="return" value={path} />
      {children}
    </form>
  );
}

export function BookingView({ d, path }: { d: Detail; path: string }) {
  const b = d.booking;
  const active = ["pending_payment", "confirmed", "in_service"].includes(b.status);
  const customer = d.role === "customer";
  const mpesa = !!providerFor("mpesa");
  const card = !!providerFor("card");
  const preview = b.amount_paid > 0 && active ? quoteRefund({ paid: b.amount_paid, policy: b.policy_snapshot.cancellation_policy, eventDate: new Date(b.service_date ?? Date.now()), initiatedBy: customer ? "customer" : "vendor" }) : null;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <Card title="Payment schedule">
          <Table head={["Instalment", "Due", "Amount", ""]}>
            {d.schedule.map((s) => (
              <tr key={s.id}>
                <Td>{s.label}</Td><Td>{dateOnly(s.due_date)}</Td><Td>{money(s.amount, b.currency)}</Td>
                <Td>
                  {s.paid_at ? <Status value="paid" /> : customer && active ? (
                    <form action={payBookingAction} className="flex flex-wrap items-end gap-2">
                      <input type="hidden" name="booking" value={b.id} /><input type="hidden" name="item" value={s.id} /><input type="hidden" name="key" value={newIdempotencyKey()} />
                      <Select name="method" aria-label="Payment method" className="!h-9 !py-0" disabled={!mpesa && !card}>
                        {mpesa && <option value="mpesa">M-Pesa</option>}{card && <option value="card">Card</option>}
                      </Select>
                      {mpesa && <Input name="phone" aria-label="M-Pesa phone number" placeholder="07XX XXX XXX" inputMode="tel" className="!h-9 w-36" />}
                      {mpesa || card ? <Submit className="!h-9">Pay {money(s.amount, b.currency)}</Submit> : <span className="text-xs text-ink-3">Payments are not configured on this deployment.</span>}
                    </form>
                  ) : <Status value="unpaid" />}
                </Td>
              </tr>
            ))}
          </Table>
          <p className="mt-3 text-xs text-ink-3">Payments are held by Aisle & Arena and released to the professional as the service is delivered.</p>
        </Card>

        {d.refunds.length > 0 && (
          <Card title="Refunds">
            <Table head={["Amount", "Status", "Reason"]}>{d.refunds.map((r) => <tr key={r.id}><Td>{money(r.amount, b.currency)}</Td><Td><Status value={r.status} /></Td><Td>{r.reason}</Td></tr>)}</Table>
          </Card>
        )}

        {customer && (b.status === "confirmed" || b.status === "in_service") && b.vendor_marked_delivered_at && !b.customer_confirmed_at && (
          <Card title="Did everything go to plan?">
            <p className="mb-3 text-sm text-ink-2">{b.vendor} marked this booking as delivered on {dateTime(b.vendor_marked_delivered_at)}. Confirm to complete the booking, or open a dispute if something went wrong.</p>
            <Op booking={b.id} op="confirm" path={path}><Submit>Confirm completion</Submit></Op>
          </Card>
        )}
        {!customer && (b.status === "confirmed" || b.status === "in_service") && !b.vendor_marked_delivered_at && (
          <Card title="Delivered the service?">
            <Op booking={b.id} op="delivered" path={path}><p className="text-sm text-ink-2">Mark as delivered once you've completed the work. The customer is asked to confirm; otherwise it completes automatically after the review window.</p><Submit>Mark as delivered</Submit></Op>
          </Card>
        )}

        {customer && b.status === "completed" && !d.review && (
          <Card title="Leave a review">
            <Op booking={b.id} op="review" path={path}>
              <Field label="Rating"><Select name="rating" defaultValue="5">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)} ({n})</option>)}</Select></Field>
              <Field label="Title"><Input name="title" maxLength={120} required /></Field>
              <Field label="Your review" hint="Only verified customers can review — that's why our reviews can be trusted."><Textarea name="body" required minLength={20} maxLength={4000} /></Field>
              <Submit>Publish review</Submit>
            </Op>
          </Card>
        )}

        {d.history.length > 0 && (
          <Card title="History">
            <ol className="space-y-1 text-sm">{d.history.map((h, i) => <li key={i} className="flex justify-between gap-3"><span>{h.from_status ? `${h.from_status.replace(/_/g, " ")} → ` : ""}<strong>{h.to_status.replace(/_/g, " ")}</strong></span><span className="text-ink-3">{dateTime(h.at)}</span></li>)}</ol>
          </Card>
        )}
      </div>

      <aside className="space-y-4">
        <Card title="Summary">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-ink-3">Status</dt><dd><Status value={b.status} /></dd></div>
            <div className="flex justify-between gap-3"><dt className="text-ink-3">Payment</dt><dd><Status value={b.payment_state} /></dd></div>
            <div className="flex justify-between gap-3"><dt className="text-ink-3">{customer ? "Professional" : "Event"}</dt><dd className="font-bold">{customer ? b.vendor : b.project_title}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-ink-3">Service date</dt><dd>{b.service_date ? dateOnly(b.service_date) : "—"}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-ink-3">Total</dt><dd className="font-bold">{money(b.total, b.currency)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-ink-3">Paid</dt><dd>{money(b.amount_paid, b.currency)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-ink-3">Cancellation</dt><dd className="capitalize">{b.policy_snapshot.cancellation_policy}</dd></div>
            {b.etims_invoice_number && <div className="flex justify-between gap-3"><dt className="text-ink-3">eTIMS invoice</dt><dd>{b.etims_invoice_number}</dd></div>}
          </dl>
          <p className="mt-3 text-xs text-ink-3">{policyDescriptions[b.policy_snapshot.cancellation_policy as keyof typeof policyDescriptions]}</p>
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
          <Card title="Dispute"><p className="text-sm"><Status value={d.dispute.status} /> {d.dispute.reason}</p></Card>
        ) : customer && (active || b.status === "completed") && (
          <Card title="Something wrong?">
            <Op booking={b.id} op="dispute" path={path}>
              <Field label="What happened?"><Textarea name="reason" required minLength={10} maxLength={2000} rows={3} /></Field>
              <Submit variant="secondary" confirm="Open a dispute? Our team will contact both sides.">Open dispute</Submit>
            </Op>
          </Card>
        )}

        {active && (
          <Card title="Cancel booking">
            <Op booking={b.id} op="cancel" path={path}>
              {preview ? <p className="text-sm text-ink-2">If you cancel now: <strong>{money(preview.refundable, b.currency)}</strong> refundable. {preview.reason}</p> : <p className="text-sm text-ink-2">Nothing has been paid yet, so cancelling costs nothing.</p>}
              <Field label="Reason"><Input name="reason" maxLength={300} /></Field>
              <label className="flex gap-2 text-sm"><input type="checkbox" name="agree" required className="mt-1" /> I understand the cancellation terms.</label>
              <Submit variant="danger" confirm="Cancel this booking?">Cancel booking</Submit>
            </Op>
          </Card>
        )}
      </aside>
    </div>
  );
}
