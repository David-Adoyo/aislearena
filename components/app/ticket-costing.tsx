"use client";

import { useEffect, useId, useRef, useState } from "react";
import { currencyExponent, formatMoney, toMinor } from "@/lib/money";
import { feeModelLabel, salesProjection, type FeeModel } from "@/lib/ticket-costing";
import { cn } from "@/lib/cn";

const models: FeeModel[] = ["buyer_pays", "fee_inclusive", "organiser_absorbs"];
const inputCls = "mt-1.5 block w-full rounded-xl border-2 border-navy/15 bg-white px-3.5 py-2.5 text-[0.95rem] text-navy outline-none transition focus:border-navy focus-visible:ring-2 focus-visible:ring-navy/30";

/**
 * Ticket costing calculator. Shows, for one ticket and for a number sold, what the buyer
 * pays, the platform's commission and what the seller receives. With `watch`, it follows
 * fields of the surrounding form (price, allocation, fee model) instead of its own inputs.
 */
export function TicketCosting({ currency, feeBps, vatBps = 0, model: fixedModel, defaultPrice = 1500, defaultQuantity = 200, watch, className }: {
  currency: string; feeBps: number; vatBps?: number; model?: FeeModel; defaultPrice?: number; defaultQuantity?: number;
  watch?: { price?: string; quantity?: string; model?: string }; className?: string;
}) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const [price, setPrice] = useState(String(defaultPrice));
  const [qty, setQty] = useState(String(defaultQuantity));
  const [model, setModel] = useState<FeeModel>(fixedModel ?? "buyer_pays");

  useEffect(() => {
    const form = ref.current?.closest("form");
    if (!form || !watch) return;
    const read = () => {
      const get = (n?: string) => (n ? (form.elements.namedItem(n) as HTMLInputElement | HTMLSelectElement | null)?.value : undefined);
      const p = get(watch.price), q = get(watch.quantity), m = get(watch.model);
      if (p !== undefined) setPrice(p);
      if (q !== undefined) setQty(q);
      if (m && (models as string[]).includes(m)) setModel(m as FeeModel);
    };
    read();
    form.addEventListener("input", read);
    form.addEventListener("change", read);
    return () => { form.removeEventListener("input", read); form.removeEventListener("change", read); };
  }, [watch]);

  const minor = toMinor(Number(price.replace(/[^0-9.]/g, "")) || 0, currency);
  const p = salesProjection(minor, Number(qty) || 0, model, feeBps, vatBps);
  const m = (n: number) => formatMoney({ amount: n, currency }, "en");
  const pct = (feeBps / 100).toLocaleString("en", { maximumFractionDigits: 2 });
  const step = currencyExponent(currency) ? "0.01" : "1";

  return (
    <div ref={ref} className={cn("border-2 border-navy bg-white", className)} aria-live="polite">
      <div className="flex flex-wrap items-baseline justify-between gap-2 bg-navy px-4 py-3 text-white">
        <p className="caps text-[0.95rem] font-bold">Ticket costing</p>
        <p className="text-sm text-white/80">Platform commission: {pct}% per ticket sold</p>
      </div>
      {!(watch?.price && watch?.quantity) && (
        <div className="grid gap-3 border-b-2 border-navy/10 p-4 sm:grid-cols-3">
          {!watch?.price && <label className="block text-sm font-bold text-navy" htmlFor={`${id}-p`}>Ticket price ({currency})
            <input id={`${id}-p`} className={inputCls} inputMode="decimal" type="number" min={0} step={step} value={price} onChange={(e) => setPrice(e.target.value)} />
          </label>}
          {!watch?.quantity && <label className="block text-sm font-bold text-navy" htmlFor={`${id}-q`}>Tickets you expect to sell
            <input id={`${id}-q`} className={inputCls} type="number" min={0} step={1} value={qty} onChange={(e) => setQty(e.target.value)} />
          </label>}
          {watch?.model ? null : fixedModel ? (
            <p className="text-sm font-bold text-navy">Who pays the fee<span className="mt-1.5 block py-2.5 font-normal">{feeModelLabel[fixedModel]}</span></p>
          ) : (
            <label className="block text-sm font-bold text-navy" htmlFor={`${id}-m`}>Who pays the fee
              <select id={`${id}-m`} className={inputCls} value={model} onChange={(e) => setModel(e.target.value as FeeModel)}>
                {models.map((k) => <option key={k} value={k}>{feeModelLabel[k]}</option>)}
              </select>
            </label>
          )}
        </div>
      )}
      <div className="grid gap-px bg-navy/10 sm:grid-cols-2">
        <div className="space-y-2 bg-white p-4 text-sm">
          <p className="caps text-xs font-bold text-apricot-deep">Per ticket</p>
          <dl className="space-y-2">
          <Row k="Buyer pays" v={m(p.perTicket.buyerPays)} />
          <Row k="Platform commission" v={`− ${m(p.perTicket.commission)}`} />
          <Row k="You receive" v={m(p.perTicket.sellerGets)} strong />
          </dl>
        </div>
        <div className="space-y-2 bg-mist p-4 text-sm">
          <p className="caps text-xs font-bold text-apricot-deep">If {p.quantity.toLocaleString("en")} sell</p>
          <dl className="space-y-2">
          <Row k="Buyers pay in total" v={m(p.buyersPay)} />
          <Row k="Platform commission" v={`− ${m(p.commission)}`} />
          <Row k="You receive" v={m(p.sellerGets)} strong />
          </dl>
        </div>
      </div>
      <p className="border-t-2 border-navy/10 px-4 py-3 text-xs leading-relaxed text-ink-2">
        {model === "buyer_pays" && "The fee is added at checkout, so you keep your full ticket price."}
        {model === "fee_inclusive" && "Buyers see one all-in price; the fee comes out of it."}
        {model === "organiser_absorbs" && "Buyers pay your price; the fee comes out of your share."}
        {" "}Free tickets carry no commission. Mobile money and card charges are covered by the platform. Your share is paid out after the event, once the settlement window passes.
        {vatBps > 0 && ` VAT on the commission (${vatBps / 100}%) is paid by the platform from its fee.`}
      </p>
    </div>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className={cn("flex items-baseline justify-between gap-3", strong && "border-t-2 border-navy/15 pt-2 text-base font-bold text-navy")}>
      <dt>{k}</dt><dd className="tabular-nums">{v}</dd>
    </div>
  );
}
