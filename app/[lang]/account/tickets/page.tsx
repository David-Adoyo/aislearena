import Link from "next/link";
import { ticketQrSvg } from "@/lib/server/ticket-qr";
import { acceptTransferAction, cancelTransferAction, reviewEventAction, transferTicketAction } from "@/lib/actions/account";
import { asService, many } from "@/lib/server/db";
import { credentialFor, myTickets } from "@/lib/server/ticketing";
import { requireViewer } from "@/lib/server/session";
import { accountNav } from "@/components/app/nav";
import { Card, dateTime, Field, Flash, Input, PortalShell, SampleTag, Select, Status, Textarea } from "@/components/app/ui";
import { pageT } from "@/lib/app-i18n";
import { Submit } from "@/components/app/client";
import { TicketCard } from "@/components/ticket-card";

export const metadata = { title: "My tickets" };

export default async function Tickets({ params, searchParams }: PageProps<"/[lang]/account/tickets">) {
  const v = await requireViewer("/account/tickets");
  const T = await pageT(params);
  const lc = T.locale;
  const [tickets, incoming, toReview] = await Promise.all([
    myTickets(v.id),
    asService((c) => many<{ id: string; event_title: string; type_name: string; from_name: string }>(c,
      `select x.id, e.title as event_title, tt.name as type_name, coalesce(nullif(p.display_name, ''), 'Someone') as from_name from public.ticket_transfers x
         join public.tickets t on t.id = x.ticket_id join public.ticket_types tt on tt.id = t.ticket_type_id join public.public_events e on e.id = t.event_id
         left join public.profiles p on p.id = x.from_user where x.status = 'pending' and lower(x.to_email) = lower($1)`, [v.email])),
    // Events you went to (a ticket was scanned in), within the review window, not yet reviewed.
    asService((c) => many<{ id: string; title: string; starts_at: string }>(c,
      `select o.id, e.title, e.starts_at from public.ticket_orders o join public.public_events e on e.id = o.event_id
        where o.buyer_id = $1 and e.starts_at < now() and e.starts_at > now() - make_interval(days => public.setting_int('review_window_days'))
          and exists (select 1 from public.tickets t where t.order_id = o.id and t.status = 'checked_in')
          and not exists (select 1 from public.reviews r where r.ticket_order_id = o.id)
        order by e.starts_at desc limit 5`, [v.id])),
  ]);
  const now = Date.now();
  const upcoming = tickets.filter((t) => new Date(t.starts_at).getTime() > now - 12 * 3600e3);
  const past = tickets.filter((t) => !upcoming.includes(t));
  const qr = new Map<string, string>();
  for (const t of upcoming) if (t.status === "valid") qr.set(t.id, ticketQrSvg(credentialFor(t), { bg: t.ticket_bg, accent: t.ticket_accent, logo: t.ticket_logo ? `/media/${t.ticket_logo}` : null, text: t.ticket_qr_text }, T("Entry QR code for {event}", { event: t.event_title })));

  return (
    <PortalShell T={T} eyebrow={T("My account")} title={T("Tickets")} nav={accountNav("/account/tickets", v, T)} subtitle={T("Show the QR code at the gate. Screenshots work offline, but a transferred ticket's old code stops working.")}>
      <Flash sp={await searchParams} T={T} />
      {incoming.length > 0 && (
        <Card title={T("Tickets sent to you")} className="mb-6">
          <ul className="space-y-3">{incoming.map((x) => (
            <li key={x.id} className="flex flex-wrap items-center justify-between gap-3"><span>{T("{from} sent you a ticket:", { from: x.from_name === "Someone" ? T("Someone") : x.from_name })} <strong>{x.type_name}</strong> · <strong>{x.event_title}</strong>.</span>
              <form action={acceptTransferAction}><input type="hidden" name="transfer" value={x.id} /><Submit>{T("Accept ticket")}</Submit></form></li>
          ))}</ul>
        </Card>
      )}
      {upcoming.length === 0 && <Card><p className="text-ink-2">{T("No upcoming tickets.")} <Link href={T.L("/events")} className="font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">{T("Browse events")}</Link></p></Card>}
      <div className="grid gap-6 md:grid-cols-2">
        {upcoming.map((t) => (
          <TicketCard key={t.id} design={{ bg: t.ticket_bg, accent: t.ticket_accent, message: t.ticket_message, showCover: t.ticket_show_cover, logo: t.ticket_logo, cover: t.cover }}
            typeName={t.type_name} badge={<SampleTag show={t.is_demo} T={T} />} title={<Link href={T.L(`/event/${t.event_slug}`)}>{t.event_title}</Link>}
            when={dateTime(t.starts_at, undefined, lc)} venue={t.venue_name} logoAlt={T("{org} logo", { org: t.org_name })}>
              {qr.has(t.id) ? (
                <div className="mx-auto w-60 max-w-full [&>svg]:block [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr.get(t.id)! }} />
              ) : <p className="py-6 text-center"><Status value={t.status} T={T} /></p>}
              {t.seat && <p className="mt-3 text-center text-base font-semibold text-navy">{t.seat}</p>}
              <p className="mt-3 text-center text-sm">{t.holder_name} · {T("Order {ref}", { ref: t.order_reference })}</p>
              {t.is_demo && <p className="mt-2 text-center text-xs font-bold text-error">{T("Sample ticket — not valid for entry.")}</p>}
              {t.status === "valid" && t.transferable && (
                t.pending_transfer ? (
                  <form action={cancelTransferAction} className="mt-4 flex items-center justify-between gap-3 text-sm"><input type="hidden" name="ticket" value={t.id} /><span>{T("Offered to {email}", { email: t.pending_transfer })}</span><Submit variant="secondary">{T("Cancel transfer")}</Submit></form>
                ) : (
                  <form action={transferTicketAction} className="mt-4 flex gap-2"><input type="hidden" name="ticket" value={t.id} />
                    <Input type="email" name="email" required placeholder={T("Friend's email")} aria-label={T("Recipient email")} className="!h-10" /><Submit variant="secondary" className="!h-10">{T("Transfer")}</Submit></form>
                )
              )}
          </TicketCard>
        ))}
      </div>
      {toReview.map((o) => (
        <Card key={o.id} title={T("How was {event}?", { event: o.title })} className="mt-6">
          <form action={reviewEventAction} className="grid gap-4">
            <input type="hidden" name="order" value={o.id} />
            <Field label={T("Rating")}><Select name="rating" defaultValue="5">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)} ({n})</option>)}</Select></Field>
            <Field label={T("Title")}><Input name="title" maxLength={120} required /></Field>
            <Field label={T("Your review")} hint={T("Only people who were at the event can review it.")}><Textarea name="body" required minLength={20} maxLength={4000} /></Field>
            <div><Submit>{T("Publish review")}</Submit></div>
          </form>
        </Card>
      ))}
      {past.length > 0 && (
        <Card title={T("Past tickets")} className="mt-6">
          <ul className="divide-y divide-line text-sm">{past.map((t) => <li key={t.id} className="flex justify-between gap-3 py-2"><span>{t.event_title} · {t.type_name}</span><Status value={t.status} T={T} /></li>)}</ul>
        </Card>
      )}
    </PortalShell>
  );
}
