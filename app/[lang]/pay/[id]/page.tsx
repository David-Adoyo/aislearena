import Link from "next/link";
import { notFound } from "next/navigation";
import { ticketQrSvg } from "@/lib/server/ticket-qr";
import { payOrderAction, refreshPaymentAction, simulateAction } from "@/lib/actions/tickets";
import { asService, many, one } from "@/lib/server/db";
import { confirmIntent, mpesaViaPaystack, newIdempotencyKey, providerFor } from "@/lib/server/payments";
import { credentialFor, getOrder } from "@/lib/server/ticketing";
import { getViewer } from "@/lib/server/session";
import { AutoRefresh, Countdown, Submit } from "@/components/app/client";
import { Card, dateTime, Field, Flash, Input, money, Notice, SampleTag, Select, Status } from "@/components/app/ui";
import { Container } from "@/components/ui";
import { pageT, type T as Tr } from "@/lib/app-i18n";

type Intent = { id: string; status: string; method: string; provider: string; provider_reference: string | null; amount: number; currency: string; failure_reason: string | null; booking_id: string | null };

async function latestIntent(where: "ticket_order_id" | "id", id: string) {
  return asService((c) => one<Intent>(c, `select id, status, method, provider, provider_reference, amount, currency, failure_reason, booking_id from public.payment_intents where ${where} = $1 order by created_at desc limit 1`, [id]));
}

function PendingPanel({ intent, ret, T }: { intent: Intent; ret: string; T: Tr }) {
  return (
    <div className="space-y-4">
      <AutoRefresh seconds={4} />
      <Notice>{intent.method === "mpesa" ? T("We've sent a payment request to your phone. Enter your M-Pesa PIN to approve — this page updates automatically.") : T("Waiting for the card payment to complete.")}</Notice>
      {intent.provider === "sandbox" && intent.provider_reference && (
        <div className="rounded-xl border-2 border-dashed border-navy/30 p-4">
          <p className="mb-3 text-xs font-semibold text-ink-3">{T("Sandbox phone — no real money")}</p>
          <div className="flex flex-wrap gap-2">
            {(["succeeded", "cancelled", "failed"] as const).map((o) => (
              <form key={o} action={simulateAction}><input type="hidden" name="ref" value={intent.provider_reference!} /><input type="hidden" name="outcome" value={o} /><input type="hidden" name="return" value={ret} />
                <Submit variant={o === "succeeded" ? "primary" : "secondary"}>{o === "succeeded" ? T("Approve (enter PIN)") : o === "cancelled" ? T("Cancel on phone") : T("Insufficient funds")}</Submit></form>
            ))}
          </div>
        </div>
      )}
      <form action={refreshPaymentAction}><input type="hidden" name="intent" value={intent.id} /><input type="hidden" name="return" value={ret} /><Submit variant="secondary">{T("I've paid — check now")}</Submit></form>
    </div>
  );
}

export default async function PayPage({ params, searchParams }: PageProps<"/[lang]/pay/[id]">) {
  const { id } = await params;
  const T = await pageT(params);
  const lc = T.locale;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const sp = await searchParams;
  const ret = `/pay/${id}`;
  const order = await getOrder(id);

  // Booking instalment payments (intent id) ---------------------------------------------
  if (!order) {
    let intent = await latestIntent("id", id);
    if (!intent) notFound();
    const v = await getViewer();
    if (intent.status === "pending") { await confirmIntent({ intentId: id }); intent = (await latestIntent("id", id))!; }
    const back = typeof sp.return === "string" && sp.return.startsWith("/") && !sp.return.startsWith("//") ? sp.return : intent.booking_id ? `/account/bookings/${intent.booking_id}` : "/account";
    return (
      <Container className="py-12">
        <div className="mx-auto max-w-xl">
          <h1 className="display text-3xl">{T("Payment {amount}", { amount: money(intent.amount, intent.currency) })}</h1>
          <div className="mt-6"><Flash sp={sp} T={T} /></div>
          <Card className="mt-4">
            <p className="mb-4 flex items-center gap-2">{T("Status:")} <Status value={intent.status} T={T} /></p>
            {intent.status === "pending" && <PendingPanel T={T} intent={intent} ret={`${ret}?return=${encodeURIComponent(back)}`} />}
            {intent.status === "succeeded" && <Notice>{T("Payment received. Thank you!")}</Notice>}
            {["failed", "cancelled", "timed_out"].includes(intent.status) && <Notice tone="warning">{intent.failure_reason ? T.message(intent.failure_reason) : T("The payment did not go through.")} {T("Nothing was charged — you can try again.")}</Notice>}
            {v && <Link href={back} className="mt-5 inline-block font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">← {T("Back to your booking")}</Link>}
          </Card>
        </div>
      </Container>
    );
  }

  // Ticket orders -------------------------------------------------------------------------
  let intent = await latestIntent("ticket_order_id", id);
  if (intent?.status === "pending") {
    await confirmIntent({ intentId: intent.id });
    intent = await latestIntent("ticket_order_id", id);
  }
  const o = (await getOrder(id))!;
  const done = o.status === "fulfilled";
  const tickets = done ? await asService((c) => many<{ id: string; event_id: string; credential_version: number; created_at: Date; holder_name: string; status: string; type_name: string }>(c,
    "select t.id, t.event_id, t.credential_version, t.created_at, t.holder_name, t.status::text, tt.name as type_name from public.tickets t join public.ticket_types tt on tt.id = t.ticket_type_id where t.order_id = $1 order by t.created_at", [id])) : [];
  const brand = { bg: o.ticket_bg, accent: o.ticket_accent, logo: o.ticket_logo ? `/media/${o.ticket_logo}` : null, text: o.ticket_qr_text };
  const qrs = tickets.filter((t) => t.status === "valid").map((t) => ({ t, svg: ticketQrSvg(credentialFor(t), brand, T("Entry QR code for {event}", { event: t.holder_name })) }));
  const mpesa = !!providerFor("mpesa"), card = !!providerFor("card");
  const expired = o.status === "expired" || (o.status === "awaiting_payment" && new Date(o.hold_expires_at) < new Date());
  const v = await getViewer();

  return (
    <Container className="py-10">
      <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[1fr_360px]">
        <div>
          <p className="eyebrow mb-2">{T("Order {ref}", { ref: o.reference })}</p>
          <h1 className="display text-3xl sm:text-4xl">{done ? T("You're going!") : expired ? T("Your hold expired") : T("Pay for your tickets")}</h1>
          <div className="mt-6"><Flash sp={sp} T={T} /></div>
          {!done && !expired && o.status === "awaiting_payment" && (
            <Card className="mt-4">
              <p className="mb-4 text-sm">{T("Tickets held for")} <strong><Countdown to={new Date(o.hold_expires_at).toISOString()} onDoneText="0:00" /></strong>. {T("Complete payment before the timer runs out.")}</p>
              {intent?.status === "pending" ? <PendingPanel T={T} intent={intent} ret={ret} /> : (
                <>
                  {intent && ["failed", "cancelled", "timed_out"].includes(intent.status) && <div className="mb-4"><Notice tone="warning">{intent.failure_reason ? T.message(intent.failure_reason) : T("The last payment attempt did not go through.")} {T("You can try again.")}</Notice></div>}
                  {!mpesa && !card ? <Notice tone="warning">{T("Payments are not configured on this deployment.")}</Notice> : (
                    <form action={payOrderAction} className="space-y-4">
                      <input type="hidden" name="order" value={o.id} /><input type="hidden" name="key" value={newIdempotencyKey()} />
                      <Field label={T("Pay with")}><Select name="method">{mpesa && <option value="mpesa">M-Pesa</option>}{card && <option value="card">{T("Card")}</option>}</Select></Field>
                      {mpesa && !mpesaViaPaystack() && <Field label={T("M-Pesa number")} hint={T("Only needed for M-Pesa")}><Input name="phone" type="tel" inputMode="tel" placeholder="0712 345 678" /></Field>}
                      {mpesaViaPaystack() && <p className="text-sm text-ink-3">{T("You'll finish on Paystack's secure page, where you enter your M-Pesa number or card details.")}</p>}
                      <Submit>{T("Pay {amount}", { amount: money(o.total, o.currency) })}</Submit>
                    </form>
                  )}
                </>
              )}
            </Card>
          )}
          {expired && !done && <Card className="mt-4"><p>{T("Your tickets were released because the payment wasn't completed in time. Nothing was charged.")}</p><Link href={T.L(`/event/${o.event_slug}`)} className="mt-3 inline-block font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">{T("Start again")}</Link></Card>}
          {done && (
            <div className="mt-4 space-y-4">
              <Notice>{T("Your tickets have been emailed to {email}. Show the QR code at the gate — each code works once.", { email: o.buyer_email })}</Notice>
              <div className="grid gap-4 sm:grid-cols-2">
                {qrs.map(({ t, svg }) => (
                  <Card key={t.id}>
                    <p className="text-xs font-medium text-navy">{t.type_name}</p>
                    <div className="mx-auto my-3 w-52 max-w-full [&>svg]:block [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
                    <p className="text-center text-sm">{t.holder_name}</p>
                    {o.is_demo && <p className="mt-1 text-center text-xs font-bold text-error">{T("Sample — not valid for entry")}</p>}
                  </Card>
                ))}
              </div>
              {v ? <Link href="/account/tickets" className="font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">{T("All my tickets")}</Link> : <p className="text-sm text-ink-2"><Link href={`/sign-in?next=/account/tickets`} className="font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">{T("Sign in with {email}", { email: o.buyer_email })}</Link> {T("to keep your tickets in your account and transfer them to friends.")}</p>}
            </div>
          )}
        </div>
        <aside>
          <Card title={T("Summary")}>
            <p className="font-bold">{o.event_title}<SampleTag show={o.is_demo} T={T} /></p>
            <p className="text-sm text-ink-2">{dateTime(o.starts_at, undefined, lc)} · {o.venue_name}</p>
            <ul className="mt-4 space-y-1.5 text-sm">{o.items.map((i, n) => <li key={n} className="flex justify-between"><span>{i.quantity} × {i.name}</span><span>{money(i.unit_face * i.quantity, o.currency)}</span></li>)}</ul>
            <dl className="mt-4 space-y-1 border-t border-line pt-3 text-sm">
              {o.fee_total > 0 && <div className="flex justify-between"><dt>{T("Booking fee")}</dt><dd>{money(o.fee_total, o.currency)}</dd></div>}
              {o.discount_total > 0 && <div className="flex justify-between"><dt>{T("Discount")}</dt><dd>−{money(o.discount_total, o.currency)}</dd></div>}
              <div className="flex justify-between text-base font-semibold text-navy"><dt>{T("Total")}</dt><dd>{o.total === 0 ? T("Free") : money(o.total, o.currency)}</dd></div>
            </dl>
            <p className="mt-3 flex items-center gap-2 text-sm">{T("Status:")} <Status value={o.status} T={T} /></p>
          </Card>
        </aside>
      </div>
    </Container>
  );
}
