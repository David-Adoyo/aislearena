"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export function Submit({ children, variant = "primary", className, confirm, name, value }: { children: ReactNode; variant?: "primary" | "secondary" | "danger" | "gold"; className?: string; confirm?: string; name?: string; value?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      aria-busy={pending}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-extrabold uppercase transition-colors disabled:cursor-wait disabled:opacity-60",
        variant === "primary" && "bg-navy text-white hover:bg-apricot hover:text-navy",
        variant === "secondary" && "border-2 border-navy text-navy hover:bg-navy hover:text-white",
        variant === "danger" && "border-2 border-error text-error hover:bg-error hover:text-white",
        variant === "gold" && "bg-apricot text-navy hover:bg-navy hover:text-white",
        className,
      )}
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

/** Polls a status endpoint and refreshes the page when the state changes (payment status, live attendance). */
export function AutoRefresh({ seconds = 3, until }: { seconds?: number; until?: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (until) return;
    const t = setInterval(() => router.refresh(), seconds * 1000);
    return () => clearInterval(t);
  }, [router, seconds, until]);
  return null;
}

export function Countdown({ to, onDoneText }: { to: string; onDoneText: string }) {
  const [left, setLeft] = useState(() => new Date(to).getTime() - Date.now());
  useEffect(() => {
    const t = setInterval(() => setLeft(new Date(to).getTime() - Date.now()), 1000);
    return () => clearInterval(t);
  }, [to]);
  if (left <= 0) return <span role="status">{onDoneText}</span>;
  const m = Math.floor(left / 60000);
  const s = Math.floor((left % 60000) / 1000);
  return <span aria-live="off" className="tabular-nums">{m}:{String(s).padStart(2, "0")}</span>;
}

/** Dynamic quotation line editor (submits as items JSON). */
export function QuoteLines({ currency }: { currency: string }) {
  const [rows, setRows] = useState([{ description: "", quantity: 1, unit_price: "" }]);
  const total = rows.reduce((s, r) => s + (Number(r.unit_price) || 0) * (r.quantity || 0), 0);
  return (
    <div>
      <input type="hidden" name="items" value={JSON.stringify(rows.filter((r) => r.description.trim()).map((r) => ({ description: r.description.trim(), quantity: r.quantity, unit_price: Math.round(Number(r.unit_price) * 100) })))} />
      <div className="space-y-2">
        {rows.map((r, i) => (
          <div key={i} className="grid grid-cols-[1fr_70px_120px_36px] gap-2">
            <input aria-label={`Line ${i + 1} description`} placeholder="Description" required={i === 0} value={r.description}
              onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))} className="rounded-lg border-2 border-navy/15 px-2.5 py-2 text-sm" />
            <input aria-label={`Line ${i + 1} quantity`} type="number" min={1} value={r.quantity}
              onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, quantity: Math.max(1, Number(e.target.value)) } : x)))} className="rounded-lg border-2 border-navy/15 px-2.5 py-2 text-sm" />
            <input aria-label={`Line ${i + 1} unit price in ${currency}`} inputMode="decimal" placeholder={`Unit (${currency})`} value={r.unit_price}
              onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, unit_price: e.target.value.replace(/[^\d.]/g, "") } : x)))} className="rounded-lg border-2 border-navy/15 px-2.5 py-2 text-sm" />
            <button type="button" aria-label={`Remove line ${i + 1}`} disabled={rows.length === 1} onClick={() => setRows(rows.filter((_, j) => j !== i))} className="rounded-lg border-2 border-navy/15 text-navy disabled:opacity-30">×</button>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between">
        <button type="button" onClick={() => setRows([...rows, { description: "", quantity: 1, unit_price: "" }])} className="text-sm font-bold text-navy underline underline-offset-4">Add line</button>
        <p className="text-sm font-bold text-navy">Subtotal: {currency} {total.toLocaleString("en", { maximumFractionDigits: 2 })}</p>
      </div>
    </div>
  );
}
