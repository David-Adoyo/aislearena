"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Minus, Plus, Ticket } from "lucide-react";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/cn";

export type PanelTicket = {
  id: string;
  name: string;
  description?: string;
  face: number;
  fee: number;
  allIn: number;
  maxPerOrder: number;
  state: "on_sale" | "few_left" | "sold_out" | "not_yet" | "closed";
};

type Labels = {
  tickets: string; selectTickets: string; maxPerOrder: string; total: string; subtotal: string; fees: string;
  checkout: string; selectAtLeastOne: string; feesIncluded: string; soldOut: string; fewLeft: string; free: string; notOnSaleYet: string; salesClosed: string;
  decrease: string; increase: string; inclFees: string;
};

export function TicketPanel({ tickets, currency, intlLocale, checkoutHref, labels, disabled }: { tickets: PanelTicket[]; currency: string; intlLocale: string; checkoutHref: string; labels: Labels; disabled?: boolean }) {
  const [qty, setQty] = useState<Record<string, number>>({});
  const router = useRouter();
  const fmt = (n: number) => (n === 0 ? labels.free : formatMoney({ amount: n, currency }, intlLocale));
  const totals = useMemo(() => {
    let face = 0, fee = 0, count = 0;
    for (const t of tickets) {
      const q = qty[t.id] ?? 0;
      face += t.face * q;
      fee += t.fee * q;
      count += q;
    }
    return { face, fee, total: face + fee, count };
  }, [qty, tickets]);

  const change = (t: PanelTicket, d: number) => setQty((s) => ({ ...s, [t.id]: Math.max(0, Math.min(t.maxPerOrder, (s[t.id] ?? 0) + d)) }));

  function go() {
    const sel = Object.entries(qty).filter(([, q]) => q > 0).map(([id, q]) => `${id}:${q}`).join(",");
    if (sel) router.push(`${checkoutHref}?sel=${encodeURIComponent(sel)}`);
  }

  return (
    <div className=" bg-white p-5 shadow-[0_24px_60px_-30px_rgba(7,13,34,0.45)] ring-2 ring-apricot sm:p-6">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-apricot text-navy"><Ticket className="h-4 w-4" aria-hidden /></span>
        {labels.selectTickets}
      </h2>
      <p className="mt-1 text-sm text-ink-3">{labels.feesIncluded}</p>
      <ul className="mt-5 divide-y divide-sand">
        {tickets.map((t) => {
          const q = qty[t.id] ?? 0;
          const out = t.state === "sold_out" || t.state === "not_yet" || t.state === "closed" || disabled;
          return (
            <li key={t.id} className={cn("flex items-center gap-4 py-4", out && "[&_p]:text-ink-2")}>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{t.name}</p>
                {t.description && <p className="text-sm text-ink-3">{t.description}</p>}
                <p className="mt-1 text-sm">
                  <span className="tabular font-semibold">{fmt(t.allIn)}</span>
                  {t.allIn > 0 && <span className="text-ink-3"> {labels.inclFees}</span>}
                  {t.state === "few_left" && <span className="ms-2 text-xs font-semibold uppercase tracking-wide text-terracotta">{labels.fewLeft}</span>}
                </p>
              </div>
              {t.state === "sold_out" || t.state === "not_yet" || t.state === "closed" ? (
                <span className="text-end text-sm font-semibold text-ink-3">{t.state === "sold_out" ? labels.soldOut : t.state === "not_yet" ? labels.notOnSaleYet : labels.salesClosed}</span>
              ) : (
                <div className="flex items-center gap-2" role="group" aria-label={t.name}>
                  <button type="button" onClick={() => change(t, -1)} disabled={out || q === 0} className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-sand hover:border-charcoal disabled:opacity-40" aria-label={`${labels.decrease}: ${t.name}`}>
                    <Minus className="h-4 w-4" aria-hidden />
                  </button>
                  <output aria-live="polite" className="tabular w-6 text-center font-semibold">{q}</output>
                  <button type="button" onClick={() => change(t, 1)} disabled={out || q >= t.maxPerOrder} className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-sand hover:border-charcoal disabled:opacity-40" aria-label={`${labels.increase}: ${t.name}`}>
                    <Plus className="h-4 w-4" aria-hidden />
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <div className="mt-2 border-t border-sand pt-4 text-sm">
        {totals.fee > 0 && (
          <>
            <div className="flex justify-between text-ink-3"><span>{labels.subtotal}</span><span className="tabular">{fmt(totals.face)}</span></div>
            <div className="mt-1 flex justify-between text-ink-3"><span>{labels.fees}</span><span className="tabular">{fmt(totals.fee)}</span></div>
          </>
        )}
        <div className="mt-2 flex items-baseline justify-between">
          <span className="font-semibold">{labels.total}</span>
          <span className="tabular text-xl font-semibold" aria-live="polite">{totals.count === 0 ? "—" : fmt(totals.total)}</span>
        </div>
      </div>
      <button type="button" onClick={go} disabled={totals.count === 0 || disabled} className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-xl bg-charcoal font-semibold text-ivory transition-colors hover:bg-apricot hover:text-navy disabled:cursor-not-allowed disabled:opacity-40">
        {totals.count === 0 ? labels.selectAtLeastOne : labels.checkout}
      </button>
    </div>
  );
}
