import Link from "next/link";
import QRCode from "qrcode";
import { acceptTransferAction, cancelTransferAction, transferTicketAction } from "@/lib/actions/account";
import { asService, many } from "@/lib/server/db";
import { credentialFor, myTickets } from "@/lib/server/ticketing";
import { requireViewer } from "@/lib/server/session";
import { accountNav } from "@/components/app/nav";
import { Card, dateTime, Flash, Input, PortalShell, SampleTag, Status } from "@/components/app/ui";
import { pageT } from "@/lib/app-i18n";
import { Submit } from "@/components/app/client";

export const metadata = { title: "My tickets" };

export default async function Tickets({ params, searchParams }: PageProps<"/[lang]/account/tickets">) {
  const v = await requireViewer("/account/tickets");
  const T = await pageT(params);
  const lc = T.locale;
  const [tickets, incoming] = await Promise.all([
    myTickets(v.id),
    asService((c) => many<{ id: string; event_title: string; type_name: string; from_name: string }>(c,
      `select x.id, e.title as event_title, tt.name as type_name, coalesce(nullif(p.display_name, ''), 'Someone') as from_name from public.ticket_transfers x
         join public.tickets t on t.id = x.ticket_id join public.ticket_types tt on tt.id = t.ticket_type_id join public.public_events e on e.id = t.event_id
         left join public.profiles p on p.id = x.from_user where x.status = 'pending' and lower(x.to_email) = lower($1)`, [v.email])),
  ]);
  const now = Date.now();
  const upcoming = tickets.filter((t) => new Date(t.starts_at).getTime() > now - 12 * 3600e3);
  const past = tickets.filter((t) => !upcoming.includes(t));
  const qr = new Map<string, string>();
  for (const t of upcoming) if (t.status === "valid") qr.set(t.id, await QRCode.toString(credentialFor(t), { type: "svg", margin: 1, errorCorrectionLevel: "M" }));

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
          <article key={t.id} className="overflow-hidden rounded-[var(--radius-lg)] bg-white ring-1 ring-line">
            <header className="bg-navy p-5 text-white">
              <p className="text-xs font-medium tracking-wide text-apricot">{t.type_name}<SampleTag show={t.is_demo} T={T} /></p>
              <h2 className="display mt-1 text-xl"><Link href={T.L(`/event/${t.event_slug}`)}>{t.event_title}</Link></h2>
              <p className="mt-1 text-sm text-white/80">{dateTime(t.starts_at, undefined, lc)} · {t.venue_name}</p>
            </header>
            <div className="p-5">
              {qr.has(t.id) ? (
                <div className="mx-auto w-56" role="img" aria-label={T("Entry QR code for {event}", { event: t.event_title })} dangerouslySetInnerHTML={{ __html: qr.get(t.id)! }} />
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
            </div>
          </article>
        ))}
      </div>
      {past.length > 0 && (
        <Card title={T("Past tickets")} className="mt-6">
          <ul className="divide-y divide-line text-sm">{past.map((t) => <li key={t.id} className="flex justify-between gap-3 py-2"><span>{t.event_title} · {t.type_name}</span><Status value={t.status} T={T} /></li>)}</ul>
        </Card>
      )}
    </PortalShell>
  );
}
