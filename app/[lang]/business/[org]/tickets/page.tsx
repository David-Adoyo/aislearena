import Link from "next/link";
import { loadOrg } from "@/lib/server/portal";
import { ticketPricingFor, ticketSalesByEvent } from "@/lib/server/organisations";
import { enableTicketSalesAction } from "@/lib/actions/business";
import { businessNav } from "@/components/app/nav";
import { Card, dateOnly, Flash, money, Notice, PortalShell, SampleTag, Stat, Status, Table, Td } from "@/components/app/ui";
import { Submit } from "@/components/app/client";
import { TicketCosting } from "@/components/app/ticket-costing";
import { ButtonLink } from "@/components/ui";
import { feeModelLabel, type FeeModel } from "@/lib/ticket-costing";

export const metadata = { title: "Ticket sales" };

export default async function BusinessTickets({ params, searchParams }: PageProps<"/[lang]/business/[org]/tickets">) {
  const { org: slug } = await params;
  const { v, org } = await loadOrg(slug, "vendor", `/business/${slug}/tickets`);
  const enabled = org.capabilities.includes("organiser");
  const [pricing, events] = await Promise.all([ticketPricingFor(org.id, org.currency, org.country_code), enabled ? ticketSalesByEvent(v.id, org.id) : Promise.resolve([])]);
  const pct = (pricing.feeBps / 100).toLocaleString("en", { maximumFractionDigits: 2 });
  const canEnable = ["owner", "admin"].includes(org.role);
  const sum = (k: "sold" | "buyersPaid" | "commission" | "sellerGets") => events.filter((e) => e.currency === org.currency).reduce((s, e) => s + e[k], 0);

  return (
    <PortalShell eyebrow={org.name} title="Ticket sales" nav={businessNav(org.slug, `/business/${org.slug}/tickets`)}
      subtitle={<>Sell tickets to your own shows, workshops, tastings and open days from this business account. The platform earns {pct}% on each paid ticket.</>}
      actions={enabled ? <ButtonLink href={`/organiser/${org.slug}/events/new`} size="sm">Create an event</ButtonLink> : undefined}>
      <Flash sp={await searchParams} />

      {!enabled ? (
        <div className="space-y-6">
          <Card title="Turn on ticket sales">
            <ul className="grid gap-3 text-[0.95rem] text-ink-2 sm:grid-cols-3">
              <li><strong className="block text-navy">Same account</strong>Ticket money lands in the same balance as your bookings and is paid out the same way.</li>
              <li><strong className="block text-navy">{pct}% per ticket</strong>Nothing to pay up front and no charge for free tickets. You choose who pays the fee.</li>
              <li><strong className="block text-navy">Gate ready</strong>QR tickets by email and in the buyer&apos;s account, with a scanner that works offline.</li>
            </ul>
            {canEnable ? (
              <form action={enableTicketSalesAction} className="mt-5">
                <input type="hidden" name="org" value={org.slug} />
                <Submit>Turn on ticket sales</Submit>
              </form>
            ) : (
              <div className="mt-5"><Notice>Ask the business owner or an admin to turn on ticket sales.</Notice></div>
            )}
          </Card>
          <TicketCosting currency={org.currency} feeBps={pricing.feeBps} vatBps={pricing.vatBps} />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-4">
            <Stat label="Tickets sold" value={sum("sold").toLocaleString("en")} />
            <Stat label="Buyers paid" value={money(sum("buyersPaid"), org.currency)} />
            <Stat label="Platform commission" value={money(sum("commission"), org.currency)} hint={`${pct}% per paid ticket`} />
            <Stat label="Your share" value={money(sum("sellerGets"), org.currency)} hint="before refunds" />
          </div>
          <Card title="Your events" action={<Link href={`/business/${org.slug}/earnings`} className="text-sm font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">Earnings &amp; payouts</Link>}>
            <Table head={["Event", "Date", "Status", "Sold", "Buyers paid", "Commission", "Your share", "Who pays the fee"]} empty="No events yet. Create one to start selling tickets.">
              {events.map((e) => (
                <tr key={e.id}>
                  <Td className="font-bold"><Link href={`/organiser/${org.slug}/events/${e.id}`} className="text-navy hover:underline">{e.title}</Link><SampleTag show={e.is_demo} /></Td>
                  <Td>{dateOnly(e.starts_at)}</Td>
                  <Td><Status value={e.status} /></Td>
                  <Td>{e.sold}/{e.capacity}</Td>
                  <Td>{money(e.buyersPaid, e.currency)}</Td>
                  <Td>{money(e.commission, e.currency)}</Td>
                  <Td className="font-bold">{money(e.sellerGets, e.currency)}</Td>
                  <Td>{feeModelLabel[e.fee_model as FeeModel] ?? e.fee_model}</Td>
                </tr>
              ))}
            </Table>
            <p className="mt-3 text-xs text-ink-2">Figures cover paid orders. Refunds reduce your share when they&apos;re processed; your balance on Earnings &amp; payouts is the final word.</p>
          </Card>
          <TicketCosting currency={org.currency} feeBps={pricing.feeBps} vatBps={pricing.vatBps} />
          <Card title="Run your events">
            <div className="flex flex-wrap gap-3">
              <ButtonLink href={`/organiser/${org.slug}`} variant="secondary" size="sm">Manage events and ticket types</ButtonLink>
              <ButtonLink href="/scan" variant="secondary" size="sm">Open the gate scanner</ButtonLink>
            </div>
          </Card>
        </div>
      )}
    </PortalShell>
  );
}
