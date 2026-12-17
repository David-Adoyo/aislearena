import { bookPromotionAction, buyPlanAction, cancelPlanAction, cancelPromotionAction, payPromotionAction } from "@/lib/actions/billing";
import * as Bill from "@/lib/server/billing";
import { asService, many } from "@/lib/server/db";
import { newIdempotencyKey } from "@/lib/server/payments";
import type { OrgContext } from "@/lib/server/organisations";
import { Submit } from "@/components/app/client";
import { Card, dateOnly, Field, Input, money, Notice, Select, Status, Table, Td } from "@/components/app/ui";

type Portal = "business" | "organiser";
const entLabel: Record<string, (v: unknown) => string> = {
  max_listings: (v) => `${v} listings`, portfolio_items: (v) => `${v} portfolio photos`, team_seats: (v) => `${v} team members`,
  analytics_level: (v) => `${v === "advanced" ? "Advanced" : "Basic"} analytics`, promotion_discount_pct: (v) => (Number(v) ? `${v}% off sponsored placements` : "Standard placement prices"),
  max_live_events: (v) => `${v} events on sale at once`,
};

function PayFields() {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="key" value={newIdempotencyKey()} />
      <Field label="Pay with"><Select name="method" defaultValue="mpesa"><option value="mpesa">M-Pesa</option><option value="card">Card</option></Select></Field>
      <Field label="M-Pesa number" hint="Only needed for M-Pesa."><Input name="phone" inputMode="tel" placeholder="07XX XXX XXX" /></Field>
    </div>
  );
}

export async function PlanView({ org, portal }: { org: OrgContext; portal: Portal }) {
  const audience = portal === "business" ? "vendor" : "organiser";
  const [plans, billing] = await Promise.all([Bill.plansFor(audience, org.currency), Bill.orgBilling(org.id)]);
  const current = billing.sub?.plan_key ?? `${audience}_free`;
  const canManage = ["owner", "admin"].includes(org.role);
  return (
    <>
      <div className="grid gap-4 md:grid-cols-2">
        {plans.map((p) => {
          const isCurrent = p.key === current;
          return (
            <Card key={p.key} title={<span className="flex items-center gap-2">{p.name}{isCurrent && <Status value="live" label="Current plan" />}</span>}>
              <p className="display text-3xl">{p.price === 0 ? "Free" : p.price ? <>{money(p.price, org.currency)}<span className="text-base font-normal text-ink-3"> / month</span></> : "Not priced in your currency yet"}</p>
              <ul className="mt-4 space-y-1 text-sm">
                {Object.entries(p.entitlements).map(([k, val]) => entLabel[k] && <li key={k}>✓ {entLabel[k](val)}</li>)}
              </ul>
              {p.price ? (
                canManage ? (
                  <form action={buyPlanAction} className="mt-5 space-y-3">
                    <input type="hidden" name="org" value={org.slug} /><input type="hidden" name="portal" value={portal} /><input type="hidden" name="plan" value={p.key} />
                    <PayFields />
                    <Submit>{isCurrent ? "Pay for another month" : `Upgrade to ${p.name}`}</Submit>
                  </form>
                ) : <p className="mt-4 text-sm text-ink-3">Ask an owner or admin to change the plan.</p>
              ) : null}
            </Card>
          );
        })}
      </div>
      {billing.sub && (
        <Card title="Your subscription" className="mt-6">
          <p className="text-sm">
            {billing.sub.cancel_at_period_end ? "Ends" : "Paid until"} <strong>{dateOnly(billing.sub.current_period_end)}</strong>.
            {" "}Plans don't renew automatically — we'll remind you before the month ends, and you pay for the next month here.
          </p>
          {canManage && !billing.sub.cancel_at_period_end && (
            <form action={cancelPlanAction} className="mt-4">
              <input type="hidden" name="org" value={org.slug} /><input type="hidden" name="portal" value={portal} />
              <Submit variant="secondary">Don't renew</Submit>
            </form>
          )}
        </Card>
      )}
      <Card title="Invoices" className="mt-6">
        <Table head={["Date", "Plan", "Amount", "Covers until", "Status"]} empty="No invoices yet.">
          {billing.invoices.map((i) => (
            <tr key={i.id}><Td>{dateOnly(i.created_at)}</Td><Td>{plans.find((p) => p.key === i.plan_key)?.name ?? i.plan_key}</Td><Td>{money(i.amount, i.currency)}</Td><Td>{dateOnly(i.period_end)}</Td><Td><Status value={i.status} /></Td></tr>
          ))}
        </Table>
      </Card>
    </>
  );
}

export async function PromoteView({ org, portal }: { org: OrgContext; portal: Portal }) {
  const [prices, billing, promos] = await Promise.all([Bill.promotionPrices(org.currency), Bill.orgBilling(org.id), Bill.orgPromotions(org.id)]);
  const targets = await asService((c) => portal === "business"
    ? many<{ id: string; title: string }>(c, "select id, title from public.listings where organisation_id = $1 and status = 'live' order by title", [org.id])
    : many<{ id: string; title: string }>(c, "select id, title from public.public_events where organisation_id = $1 and status = 'published' and ends_at > now() order by starts_at", [org.id]));
  const kind = portal === "business" ? "listing" : "event";
  const placements = (Object.keys(Bill.placementInfo) as Bill.Placement[]).filter((p) => Bill.placementInfo[p].audience === "both" || Bill.placementInfo[p].audience === (portal === "business" ? "vendor" : "organiser"));
  const canManage = ["owner", "admin"].includes(org.role);
  const today = new Date().toISOString().slice(0, 10);
  return (
    <>
      <Notice>Sponsored placements are always labelled “Sponsored”. They never change ratings, reviews or the order of non-sponsored results.</Notice>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {placements.map((p) => {
          const price = prices.find((x) => x.placement === p);
          return (
            <Card key={p} title={Bill.placementInfo[p].name}>
              <p className="text-sm text-ink-2">{Bill.placementInfo[p].where}</p>
              <p className="mt-3 font-bold">{price ? <>{money(price.price_per_week, org.currency)} per week{billing.promotionDiscountPct > 0 && <span className="text-success"> · {billing.promotionDiscountPct}% off on your plan</span>}</> : `Not priced in ${org.currency} yet`}</p>
              {price && <p className="text-xs text-ink-3">Up to {price.max_concurrent} sponsors at a time.</p>}
            </Card>
          );
        })}
      </div>

      {canManage && (
        <Card title="Book a placement" className="mt-6">
          {targets.length === 0 ? <p className="text-sm text-ink-3">{portal === "business" ? "Publish a listing first — only live listings can be promoted." : "Only published events can be promoted."}</p> : (
            <form action={bookPromotionAction} className="space-y-4">
              <input type="hidden" name="org" value={org.slug} /><input type="hidden" name="portal" value={portal} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={portal === "business" ? "Listing" : "Event"}><Select name="target" required>{targets.map((t) => <option key={t.id} value={`${kind}:${t.id}`}>{t.title}</option>)}</Select></Field>
                <Field label="Placement"><Select name="placement" required>{placements.map((p) => <option key={p} value={p}>{Bill.placementInfo[p].name}</option>)}</Select></Field>
                <Field label="Start date"><Input type="date" name="starts" min={today} defaultValue={today} required /></Field>
                <Field label="Weeks"><Select name="weeks" defaultValue="1">{[1, 2, 3, 4, 6, 8, 12].map((w) => <option key={w} value={w}>{w}</option>)}</Select></Field>
              </div>
              <PayFields />
              <Submit>Book and pay</Submit>
            </form>
          )}
        </Card>
      )}

      <Card title="Your placements" className="mt-6">
        <Table head={["What", "Placement", "Dates", "Price", "Status", ""]} empty="No placements yet.">
          {promos.map((p) => (
            <tr key={p.id}>
              <Td>{p.target}</Td><Td>{Bill.placementInfo[p.placement].name}</Td><Td>{dateOnly(p.starts_at)} – {dateOnly(p.ends_at)}</Td>
              <Td>{p.amount != null ? money(p.amount, p.currency!) : "—"}</Td><Td><Status value={p.status} /></Td>
              <Td>{p.status === "pending_payment" && canManage && p.order_id && (
                <div className="flex flex-wrap gap-2">
                  <form action={payPromotionAction}><input type="hidden" name="org" value={org.slug} /><input type="hidden" name="portal" value={portal} /><input type="hidden" name="order" value={p.order_id} /><input type="hidden" name="method" value="mpesa" /><input type="hidden" name="key" value={newIdempotencyKey()} /><Submit variant="secondary">Pay</Submit></form>
                  <form action={cancelPromotionAction}><input type="hidden" name="org" value={org.slug} /><input type="hidden" name="portal" value={portal} /><input type="hidden" name="promotion" value={p.id} /><Submit variant="secondary">Remove</Submit></form>
                </div>
              )}</Td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
