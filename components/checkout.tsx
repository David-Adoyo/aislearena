"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import QRCode from "qrcode";
import { CheckCircle2, Clock, CreditCard, Smartphone } from "lucide-react";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/cn";

export type CheckoutLine = { id: string; name: string; qty: number; face: number; fee: number; allIn: number };

type Labels = {
  hold: string; holdExpired: string; details: string; pay: string; done: string; fullName: string; email: string; phone: string;
  terms: string; payNow: string; register: string; method: string; sandbox: string; processing: string; confirmed: string;
  confirmedBody: string; orderSummary: string; restart: string; subtotal: string; fees: string; total: string; free: string;
};

const inputCls = "h-12 w-full rounded-[var(--radius-md)] border border-sand bg-white px-3.5 text-[0.95rem] focus:border-charcoal focus:outline-none focus:ring-2 focus:ring-charcoal/10";

/**
 * SANDBOX checkout (masterplan A2.6). The real flow — inventory holds, M-Pesa STK /
 * card PSP, signed Ed25519 credentials — arrives in Stages 6–7 behind the payment
 * provider interface. This component never takes money and issues unsigned,
 * clearly-marked SANDBOX QR codes that the scanner will reject.
 */
export function Checkout({
  eventTitle, eventHref, lines, currency, intlLocale, holdMinutes, payments, dialCode, labels,
}: {
  eventTitle: string; eventHref: string; lines: CheckoutLine[]; currency: string; intlLocale: string; holdMinutes: number;
  payments: string[]; dialCode: string; labels: Labels;
}) {
  const id = useId();
  const [step, setStep] = useState<"details" | "processing" | "done">("details");
  const [remaining, setRemaining] = useState(holdMinutes * 60);
  const [method, setMethod] = useState(payments[0] ?? "Cards");
  const [qrs, setQrs] = useState<{ ref: string; name: string; img: string }[]>([]);
  const [buyer, setBuyer] = useState({ name: "", email: "", phone: "" });
  const [error, setError] = useState<string | null>(null);

  const face = lines.reduce((s, l) => s + l.face * l.qty, 0);
  const fee = lines.reduce((s, l) => s + l.fee * l.qty, 0);
  const total = face + fee;
  const fmt = (n: number) => (n === 0 ? labels.free : formatMoney({ amount: n, currency }, intlLocale));

  useEffect(() => {
    if (step !== "details") return;
    const t = setInterval(() => setRemaining((r) => Math.max(0, r - 1)), 1000);
    return () => clearInterval(t);
  }, [step]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") ?? "").trim();
    const email = String(fd.get("email") ?? "").trim();
    if (name.length < 2 || !/^\S+@\S+\.\S+$/.test(email) || !fd.get("terms")) {
      setError(labels.terms);
      return;
    }
    setError(null);
    setBuyer({ name, email, phone: String(fd.get("phone") ?? "") });
    setStep("processing");
    const order = `SBX-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const tickets: { ref: string; name: string; img: string }[] = [];
    for (const l of lines) {
      for (let i = 0; i < l.qty; i++) {
        const ref = `${order}-${tickets.length + 1}`;
        const img = await QRCode.toDataURL(`SANDBOX|NOT-VALID-FOR-ENTRY|${ref}`, { margin: 1, width: 240, color: { dark: "#1F1C19", light: "#FFFFFF" } });
        tickets.push({ ref, name: l.name, img });
      }
    }
    await new Promise((r) => setTimeout(r, 900));
    setQrs(tickets);
    setStep("done");
  }

  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");
  const expired = remaining === 0 && step === "details";

  const summary = (
    <aside className="rounded-[var(--radius-xl)] border border-sand bg-white p-6 lg:sticky lg:top-24">
      <h2 className="font-semibold">{labels.orderSummary}</h2>
      <p className="mt-1 text-sm text-ink-3">{eventTitle}</p>
      <ul className="mt-4 space-y-2 text-sm">
        {lines.map((l) => (
          <li key={l.id} className="flex justify-between gap-4">
            <span>{l.qty} × {l.name}</span>
            <span className="tabular">{fmt(l.allIn * l.qty)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4 space-y-1 border-t border-sand pt-4 text-sm">
        <div className="flex justify-between text-ink-3"><span>{labels.subtotal}</span><span className="tabular">{fmt(face)}</span></div>
        <div className="flex justify-between text-ink-3"><span>{labels.fees}</span><span className="tabular">{fmt(fee)}</span></div>
        <div className="flex justify-between pt-2 text-base font-semibold"><span>{labels.total}</span><span className="tabular">{fmt(total)}</span></div>
      </div>
    </aside>
  );

  if (step === "done") {
    return (
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div>
          <div role="status" className="flex items-start gap-3 rounded-[var(--radius-lg)] bg-success/10 p-5 text-success">
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0" aria-hidden />
            <div>
              <p className="display text-2xl text-charcoal">{labels.confirmed}</p>
              <p className="mt-1 text-sm text-ink-2">{labels.confirmedBody}</p>
            </div>
          </div>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {qrs.map((q) => (
              <li key={q.ref} className="relative overflow-hidden rounded-[var(--radius-lg)] border border-sand bg-white p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-error">Sandbox · not valid for entry</p>
                <p className="mt-2 font-semibold">{q.name}</p>
                <p className="text-sm text-ink-3">{buyer.name}</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={q.img} alt={`Sandbox QR code ${q.ref}`} width={200} height={200} className="mx-auto mt-4" />
                <p className="tabular mt-2 text-center text-xs text-ink-3">{q.ref}</p>
              </li>
            ))}
          </ul>
          <Link href={eventHref} className="mt-8 inline-flex h-11 items-center rounded-full border border-charcoal px-5 text-sm font-semibold hover:bg-charcoal hover:text-ivory">
            {labels.restart}
          </Link>
        </div>
        {summary}
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div>
        <p className="mb-5 rounded-[var(--radius-md)] border border-dashed border-warning/50 bg-warning/5 p-3 text-sm text-warning">{labels.sandbox}</p>
        <div className={cn("mb-6 flex items-center gap-2 text-sm font-semibold", expired ? "text-error" : "text-ink-2")} aria-live="polite">
          <Clock className="h-4 w-4" aria-hidden />
          {expired ? labels.holdExpired : <>{labels.hold} <span className="tabular">{mm}:{ss}</span></>}
        </div>
        {expired ? (
          <Link href={eventHref} className="inline-flex h-12 items-center rounded-xl bg-charcoal px-6 font-extrabold uppercase text-ivory">{labels.restart}</Link>
        ) : (
          <form onSubmit={submit} className="space-y-8" noValidate>
            <fieldset>
              <legend className="display mb-4 text-2xl">{labels.details}</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor={`${id}-n`} className="mb-1.5 block text-sm font-semibold">{labels.fullName}</label>
                  <input id={`${id}-n`} name="name" required autoComplete="name" className={inputCls} />
                </div>
                <div>
                  <label htmlFor={`${id}-e`} className="mb-1.5 block text-sm font-semibold">{labels.email}</label>
                  <input id={`${id}-e`} name="email" type="email" required autoComplete="email" className={inputCls} />
                </div>
                <div>
                  <label htmlFor={`${id}-p`} className="mb-1.5 block text-sm font-semibold">{labels.phone}</label>
                  <div className="flex">
                    <span className="inline-flex items-center rounded-s-[var(--radius-md)] border border-e-0 border-sand bg-champagne px-3 text-sm text-ink-2" dir="ltr">{dialCode}</span>
                    <input id={`${id}-p`} name="phone" type="tel" autoComplete="tel-national" className={cn(inputCls, "rounded-s-none")} dir="ltr" />
                  </div>
                </div>
              </div>
            </fieldset>
            {total > 0 && (
              <fieldset>
                <legend className="display mb-4 text-2xl">{labels.method}</legend>
                <div className="grid gap-2 sm:grid-cols-3">
                  {payments.map((p) => (
                    <label key={p} className={cn("flex cursor-pointer items-center gap-2 rounded-[var(--radius-md)] border p-3.5 text-sm font-medium", method === p ? "border-charcoal bg-champagne" : "border-sand bg-white")}>
                      <input type="radio" name="method" value={p} checked={method === p} onChange={() => setMethod(p)} className="accent-charcoal" />
                      {/money|pesa|upi|pix|wave|pay|momo|cash/i.test(p) ? <Smartphone className="h-4 w-4 text-ink-3" aria-hidden /> : <CreditCard className="h-4 w-4 text-ink-3" aria-hidden />}
                      {p}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <label className="flex items-start gap-3 text-sm text-ink-2">
              <input type="checkbox" name="terms" required className="mt-1 h-4 w-4 accent-charcoal" />
              <span>{labels.terms}</span>
            </label>
            {error && <p role="alert" className="text-sm text-error">{error}</p>}
            <button type="submit" disabled={step === "processing"} className="inline-flex h-13 w-full items-center justify-center rounded-xl bg-charcoal px-8 font-extrabold uppercase text-ivory hover:bg-apricot hover:text-navy disabled:opacity-60 sm:w-auto">
              {step === "processing" ? labels.processing : total === 0 ? labels.register : labels.payNow.replace("{amount}", fmt(total))}
            </button>
          </form>
        )}
      </div>
      {summary}
    </div>
  );
}
