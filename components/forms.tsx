"use client";

import { useActionState, useId } from "react";
import { CheckCircle2 } from "lucide-react";
import { apply, sendEnquiry, subscribe, type FormState } from "@/app/actions";
import { cn } from "@/lib/cn";

const initial: FormState = { status: "idle" };

const inputCls =
  "h-12 w-full rounded-[var(--radius-md)] border-2 border-navy/15 bg-white px-3.5 text-[0.95rem] text-charcoal placeholder:text-ink-3/80 focus:border-charcoal focus:outline-none focus:ring-2 focus:ring-charcoal/10 aria-[invalid=true]:border-error";

function Field({ id, label, error, children, className }: { id: string; label: string; error?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-charcoal">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-err`} className="mt-1.5 text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}

/** Off-screen honeypot field; real users never fill it. */
function Honeypot() {
  return (
    <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
      <label>
        Website <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}

function Success({ text }: { text: string }) {
  return (
    <p role="status" className="flex items-start gap-2 rounded-[var(--radius-md)] bg-success/10 p-4 text-sm font-medium text-success">
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      {text}
    </p>
  );
}

export function NewsletterForm({ labels, dark }: { labels: { email: string; subscribe: string; done: string }; dark?: boolean }) {
  const [state, action, pending] = useActionState(subscribe, initial);
  const id = useId();
  if (state.status === "ok") return <Success text={labels.done} />;
  return (
    <form action={action} className={cn("relative flex flex-col gap-3", !dark && "sm:flex-row")} noValidate>
      <Honeypot />
      <label htmlFor={id} className="sr-only">
        {labels.email}
      </label>
      <input
        id={id}
        name="email"
        type="email"
        required
        autoComplete="email"
        placeholder={labels.email}
        aria-invalid={!!state.errors?.email}
        className={dark ? "h-12 w-full border-0 border-b-2 border-white/50 bg-transparent px-0 text-white placeholder:text-white/60 focus:border-apricot focus:outline-none" : cn(inputCls, "flex-1 rounded-full px-5")}
      />
      <button type="submit" disabled={pending} className={cn("h-12 shrink-0 rounded-full px-7 text-sm font-semibold transition-colors", dark ? "self-start bg-apricot text-navy hover:bg-white" : "bg-navy text-white hover:bg-apricot hover:text-navy")}>
        {labels.subscribe}
      </button>
      {state.errors?.email && <p className={cn("text-sm", !dark && "sm:absolute sm:-bottom-6", dark ? "text-apricot" : "text-error")}>{state.errors.email}</p>}
    </form>
  );
}

export type EnquiryLabels = { title: string; lead: string; name: string; email: string; phone: string; date: string; guests: string; message: string; send: string; sending: string; sent: string; error: string };

export function EnquiryForm({ vendor, labels }: { vendor: string; labels: EnquiryLabels }) {
  const [state, action, pending] = useActionState(sendEnquiry, initial);
  const id = useId();
  if (state.status === "ok") return <Success text={labels.sent} />;
  const err = state.errors ?? {};
  return (
    <form action={action} className="relative grid gap-4 sm:grid-cols-2" noValidate>
      <Honeypot />
      <input type="hidden" name="vendor" value={vendor} />
      <Field id={`${id}-n`} label={labels.name} error={err.name}>
        <input id={`${id}-n`} name="name" required autoComplete="name" className={inputCls} aria-invalid={!!err.name} />
      </Field>
      <Field id={`${id}-e`} label={labels.email} error={err.email}>
        <input id={`${id}-e`} name="email" type="email" required autoComplete="email" className={inputCls} aria-invalid={!!err.email} />
      </Field>
      <Field id={`${id}-p`} label={labels.phone} error={err.phone}>
        <input id={`${id}-p`} name="phone" type="tel" autoComplete="tel" className={inputCls} aria-invalid={!!err.phone} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field id={`${id}-d`} label={labels.date} error={err.date}>
          <input id={`${id}-d`} name="date" type="date" className={inputCls} aria-invalid={!!err.date} />
        </Field>
        <Field id={`${id}-g`} label={labels.guests} error={err.guests}>
          <input id={`${id}-g`} name="guests" type="number" min={1} inputMode="numeric" className={inputCls} aria-invalid={!!err.guests} />
        </Field>
      </div>
      <Field id={`${id}-m`} label={labels.message} error={err.message} className="sm:col-span-2">
        <textarea id={`${id}-m`} name="message" required rows={4} className={cn(inputCls, "h-auto py-3")} aria-invalid={!!err.message} />
      </Field>
      {state.status === "error" && (
        <p role="alert" className="text-sm text-error sm:col-span-2">
          {labels.error}
        </p>
      )}
      <button type="submit" disabled={pending} className="h-12 rounded-xl bg-charcoal px-6 font-semibold text-ivory hover:bg-apricot hover:text-navy sm:col-span-2">
        {pending ? labels.sending : labels.send}
      </button>
    </form>
  );
}

export function ApplicationForm({
  kind,
  countries,
  categories,
  labels,
}: {
  kind: "vendor" | "organiser";
  countries: { code: string; name: string }[];
  categories?: { slug: string; name: string }[];
  labels: { business: string; name: string; email: string; phone: string; country: string; city: string; category: string; links: string; consent: string; submit: string; sending: string; done: string; error: string };
}) {
  const [state, action, pending] = useActionState(apply, initial);
  const id = useId();
  if (state.status === "ok") return <Success text={labels.done} />;
  const err = state.errors ?? {};
  return (
    <form action={action} className="relative grid gap-4 sm:grid-cols-2" noValidate>
      <Honeypot />
      <input type="hidden" name="kind" value={kind} />
      <Field id={`${id}-b`} label={labels.business} error={err.business} className="sm:col-span-2">
        <input id={`${id}-b`} name="business" required autoComplete="organization" className={inputCls} aria-invalid={!!err.business} />
      </Field>
      <Field id={`${id}-n`} label={labels.name} error={err.name}>
        <input id={`${id}-n`} name="name" required autoComplete="name" className={inputCls} aria-invalid={!!err.name} />
      </Field>
      <Field id={`${id}-e`} label={labels.email} error={err.email}>
        <input id={`${id}-e`} name="email" type="email" required autoComplete="email" className={inputCls} aria-invalid={!!err.email} />
      </Field>
      <Field id={`${id}-p`} label={labels.phone} error={err.phone}>
        <input id={`${id}-p`} name="phone" type="tel" autoComplete="tel" className={inputCls} aria-invalid={!!err.phone} />
      </Field>
      <Field id={`${id}-c`} label={labels.country} error={err.country}>
        <select id={`${id}-c`} name="country" required defaultValue="" className={inputCls} aria-invalid={!!err.country}>
          <option value="" disabled>—</option>
          {countries.map((c) => (
            <option key={c.code} value={c.code}>{c.name}</option>
          ))}
        </select>
      </Field>
      <Field id={`${id}-ci`} label={labels.city} error={err.city}>
        <input id={`${id}-ci`} name="city" required autoComplete="address-level2" className={inputCls} aria-invalid={!!err.city} />
      </Field>
      {categories ? (
        <Field id={`${id}-cat`} label={labels.category} error={err.category}>
          <select id={`${id}-cat`} name="category" defaultValue="" className={inputCls}>
            <option value="">—</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}</option>
            ))}
          </select>
        </Field>
      ) : (
        <div />
      )}
      <Field id={`${id}-l`} label={labels.links} error={err.links} className="sm:col-span-2">
        <input id={`${id}-l`} name="links" className={inputCls} placeholder="https://" />
      </Field>
      <label className="flex items-start gap-3 text-sm text-ink-2 sm:col-span-2">
        <input type="checkbox" name="consent" required className="mt-1 h-4 w-4 accent-charcoal" aria-invalid={!!err.consent} />
        <span>{labels.consent}</span>
      </label>
      {state.status === "error" && (
        <p role="alert" className="text-sm text-error sm:col-span-2">
          {labels.error}
        </p>
      )}
      <button type="submit" disabled={pending} className="h-12 rounded-xl bg-charcoal px-6 font-semibold text-ivory hover:bg-apricot hover:text-navy sm:col-span-2 sm:justify-self-start">
        {pending ? labels.sending : labels.submit}
      </button>
    </form>
  );
}
