import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";
import { Container } from "@/components/ui";
import type { T } from "@/lib/app-i18n";

/** Shared building blocks for signed-in areas (account, business, organiser, admin). */

export function money(amount: number | null | undefined, currency: string) {
  return amount == null ? "—" : formatMoney({ amount, currency }, "en");
}

const intl = (locale?: string) => (locale === "sw" ? "sw-KE" : "en-GB");
export function dateTime(d: Date | string | null | undefined, tz?: string, locale?: string) {
  if (!d) return "—";
  return new Intl.DateTimeFormat(intl(locale), { dateStyle: "medium", timeStyle: "short", timeZone: tz ?? "Africa/Nairobi" }).format(new Date(d));
}
export function dateOnly(d: Date | string | null | undefined, locale?: string) {
  if (!d) return "—";
  return new Intl.DateTimeFormat(intl(locale), { dateStyle: "medium", timeZone: "UTC" }).format(new Date(typeof d === "string" && d.length === 10 ? `${d}T00:00:00Z` : d));
}

export function Flash({ sp, T }: { sp: Record<string, string | string[] | undefined>; T?: T }) {
  const ok = typeof sp.ok === "string" ? sp.ok : null;
  const error = typeof sp.error === "string" ? sp.error : null;
  if (!ok && !error) return null;
  return (
    <div role={error ? "alert" : "status"} className={cn("mb-6 flex items-start gap-3 rounded-xl border-2 p-4 text-sm font-medium", error ? "border-error/40 bg-error/5 text-error" : "border-success/40 bg-success/5 text-success")}>
      {error ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />}
      <span>{T ? T.message((error ?? ok)!) : (error ?? ok)}</span>
    </div>
  );
}

export function Card({ title, action, children, className }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-[var(--radius-lg)] border border-sand bg-ivory p-5 sm:p-6", className)}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {title && <h2 className="text-lg font-semibold tracking-tight text-navy">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-sand bg-ivory p-5">
      <p className="text-xs font-medium tracking-wide text-ink-3">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-navy">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-3">{hint}</p>}
    </div>
  );
}

const inputCls = "mt-1.5 block w-full rounded-xl border-2 border-navy/15 bg-white px-3.5 py-2.5 text-[0.95rem] text-navy outline-none transition focus:border-navy focus-visible:ring-2 focus-visible:ring-navy/30";

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block text-sm font-bold text-navy", className)}>
      {label}
      {children}
      {hint && <span className="mt-1 block text-xs font-normal text-ink-3">{hint}</span>}
    </label>
  );
}
export const Input = (p: ComponentProps<"input">) => <input {...p} className={cn(inputCls, p.className)} />;
export const Textarea = (p: ComponentProps<"textarea">) => <textarea rows={4} {...p} className={cn(inputCls, p.className)} />;
export const Select = ({ children, ...p }: ComponentProps<"select">) => (
  <select {...p} className={cn(inputCls, "pr-8", p.className)}>
    {children}
  </select>
);

export function Table({ head, children, empty, T, label }: { head: string[]; children: ReactNode; empty?: string; T?: T; label?: string }) {
  const hasRows = Array.isArray(children) ? children.length > 0 : !!children;
  // Focusable so keyboard users can scroll a table wider than its box (longer Kiswahili words, small screens).
  return (
    <div className="overflow-x-auto rounded-xl border border-sand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy" tabIndex={0} role="region" aria-label={label ?? head.filter(Boolean).join(", ")}>
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead className="bg-champagne/60 text-xs uppercase tracking-wide text-ink-3">
          <tr>{head.map((h) => <th key={h} scope="col" className="px-3 py-2.5 font-bold">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-sand bg-white">
          {hasRows ? children : (
            <tr><td colSpan={head.length} className="px-3 py-6 text-center text-ink-3">{empty ?? (T ? T("Nothing here yet.") : "Nothing here yet.")}</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
export const Td = ({ children, className }: { children?: ReactNode; className?: string }) => <td className={cn("px-3 py-2.5 align-top", className)}>{children}</td>;

const statusTone: Record<string, "success" | "warning" | "error" | "neutral" | "dark"> = {
  confirmed: "success", completed: "success", closed: "neutral", paid: "success", fulfilled: "success", published: "success", succeeded: "success", approved: "success", valid: "success", live: "success", deposit_paid: "success", accepted: "success", checked_in: "neutral",
  pending_payment: "warning", awaiting_payment: "warning", pending: "warning", in_review: "warning", pending_approval: "warning", requested: "warning", awaiting_approval: "warning", submitted: "warning", open: "warning", quoted: "warning", responded: "neutral", draft: "neutral", sent: "warning", partially_paid: "warning", unpaid: "warning", processing: "warning",
  cancelled: "error", cancelled_by_customer: "error", cancelled_by_vendor: "error", failed: "error", rejected: "error", disputed: "error", expired: "neutral", refunded: "neutral", revoked: "error", superseded: "neutral", overdue: "error", postponed: "warning",
};
export function Status({ value, label, T }: { value: string; label?: string; T?: T }) {
  const tone = statusTone[value] ?? "neutral";
  return (
    <span className={cn("inline-flex rounded-lg px-2 py-0.5 text-[0.7rem] font-semibold tracking-wide",
      tone === "success" && "bg-success/10 text-success", tone === "warning" && "bg-warning/10 text-warning", tone === "error" && "bg-error/10 text-error",
      tone === "neutral" && "bg-champagne text-navy", tone === "dark" && "bg-apricot text-navy")}>
      {label ?? (T ? T.status(value) : value.replace(/_/g, " "))}
    </span>
  );
}

export function SampleTag({ show = true, T }: { show?: boolean; T?: T }) {
  return show ? <span className="ml-2 inline-flex rounded-md border border-navy/30 px-1.5 py-0.5 align-middle text-[0.65rem] font-semibold text-navy/70">{T ? T("Sample") : "Sample"}</span> : null;
}

export type NavItem = { href: string; label: string; active?: boolean; count?: number };

export function PortalShell({ title, subtitle, nav, children, eyebrow, actions, T }: { title: string; subtitle?: ReactNode; nav: NavItem[]; children: ReactNode; eyebrow?: string; actions?: ReactNode; T?: T }) {
  return (
    <Container className="py-8 sm:py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
          <h1 className="display text-[2rem] leading-tight sm:text-[2.6rem]">{title}</h1>
          {subtitle && <div className="mt-2 text-ink-2">{subtitle}</div>}
        </div>
        {actions}
      </div>
      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <nav aria-label={T ? T("{title} sections", { title }) : `${title} sections`} className="-mx-5 min-w-0 overflow-x-auto px-5 lg:mx-0 lg:px-0">
          <ul className="flex gap-2 lg:flex-col lg:gap-1">
            {nav.map((n) => (
              <li key={n.href}>
                <Link href={n.href} aria-current={n.active ? "page" : undefined}
                  className={cn("flex items-center justify-between gap-3 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-bold transition-colors",
                    n.active ? "bg-navy text-white" : "text-navy hover:bg-champagne")}>
                  {n.label}
                  {!!n.count && <span className={cn("rounded-md px-1.5 text-xs", n.active ? "bg-white/20" : "bg-apricot text-navy")}>{n.count}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0">{children}</div>
      </div>
    </Container>
  );
}

export function PlatformUnavailable() {
  return (
    <Container className="py-16">
      <div className="max-w-2xl rounded-[var(--radius-lg)] border-2 border-navy bg-ivory p-8">
        <h1 className="display text-3xl">Accounts are not available on this deployment</h1>
        <p className="mt-3 leading-relaxed text-ink-2">
          Planning workspaces, bookings, ticket purchases and business tools need the platform database, which is not connected here yet.
          Browsing events and professionals still works.
        </p>
        <p className="mt-3 text-sm text-ink-3">For operators: set DATABASE_URL and SESSION_SECRET — see docs/env.md.</p>
        <Link href="/" className="mt-6 inline-flex h-11 items-center rounded-xl bg-navy px-5 text-sm font-semibold text-white hover:bg-apricot hover:text-navy">Back to home</Link>
      </div>
    </Container>
  );
}

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warning" }) {
  return <p className={cn("rounded-xl p-3.5 text-sm", tone === "warning" ? "bg-warning/10 text-warning" : "bg-champagne text-navy")}>{children}</p>;
}
