import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

export function Container({ className, children, ...rest }: ComponentProps<"div">) {
  return (
    <div className={cn("mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-10", className)} {...rest}>
      {children}
    </div>
  );
}

export function Section({ className, children, tone = "ivory", id, labelledBy }: { className?: string; children: ReactNode; tone?: "ivory" | "champagne" | "charcoal"; id?: string; labelledBy?: string }) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cn(
        "py-16 sm:py-24",
        tone === "champagne" && "bg-champagne",
        tone === "charcoal" && "on-dark bg-charcoal text-ivory",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function SectionHeader({ id, eyebrow, title, lead, action, dark }: { id?: string; eyebrow?: string; title: string; lead?: string; action?: ReactNode; dark?: boolean }) {
  return (
    <div className="mb-10 flex flex-col gap-6 sm:mb-14 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        {eyebrow && <p className={cn("eyebrow mb-3", dark && "!text-gold")}>{eyebrow}</p>}
        <h2 id={id} className={cn("display text-[2rem] leading-[1.08] sm:text-[2.6rem]", dark ? "text-ivory" : "text-charcoal")}>
          {title}
        </h2>
        {lead && <p className={cn("mt-4 text-base leading-relaxed sm:text-lg", dark ? "text-sand" : "text-ink-2")}>{lead}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

type ButtonVariant = "primary" | "secondary" | "ghost" | "gold" | "light";
const buttonStyles: Record<ButtonVariant, string> = {
  primary: "bg-charcoal text-ivory hover:bg-[#35302b]",
  secondary: "border border-charcoal/80 text-charcoal hover:bg-charcoal hover:text-ivory",
  ghost: "text-charcoal underline-offset-4 hover:underline",
  gold: "bg-gold text-charcoal hover:bg-[#c29f68]",
  light: "border border-ivory/40 text-ivory hover:bg-ivory hover:text-charcoal",
};

export function buttonClass(variant: ButtonVariant = "primary", size: "md" | "lg" | "sm" = "md") {
  return cn(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50",
    size === "lg" && "h-13 px-7 text-[0.95rem]",
    size === "md" && "h-11 px-5 text-sm",
    size === "sm" && "h-9 px-4 text-[0.8rem]",
    buttonStyles[variant],
  );
}

export function ButtonLink({ href, variant = "primary", size = "md", className, children, ...rest }: { href: string; variant?: ButtonVariant; size?: "md" | "lg" | "sm" } & Omit<ComponentProps<typeof Link>, "href">) {
  return (
    <Link href={href} className={cn(buttonClass(variant, size), className)} {...rest}>
      {children}
    </Link>
  );
}

export function TextLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-1.5 text-sm font-semibold text-charcoal", className)}>
      <span className="underline decoration-sand decoration-1 underline-offset-[6px] transition-colors group-hover:decoration-charcoal">{children}</span>
      <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden />
    </Link>
  );
}

export function Badge({ children, tone = "neutral", className }: { children: ReactNode; tone?: "neutral" | "sample" | "success" | "warning" | "error" | "dark"; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.08em]",
        tone === "neutral" && "bg-champagne text-ink-2",
        tone === "sample" && "border border-dashed border-gold-text/60 bg-ivory/90 text-gold-text",
        tone === "success" && "bg-success/10 text-success",
        tone === "warning" && "bg-warning/10 text-warning",
        tone === "error" && "bg-error/10 text-error",
        tone === "dark" && "bg-charcoal text-ivory",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Breadcrumbs({ items, label = "Breadcrumb" }: { items: { name: string; href?: string }[]; label?: string }) {
  return (
    <nav aria-label={label} className="text-[0.8rem] text-ink-3">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight className="h-3 w-3 text-sand rtl:rotate-180" aria-hidden />}
            {it.href && i < items.length - 1 ? (
              <Link href={it.href} className="hover:text-charcoal hover:underline underline-offset-4">
                {it.name}
              </Link>
            ) : (
              <span aria-current={i === items.length - 1 ? "page" : undefined} className="text-ink-2">
                {it.name}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHero({ eyebrow, title, lead, children, crumbs }: { eyebrow?: string; title: string; lead?: string; children?: ReactNode; crumbs?: ReactNode }) {
  return (
    <header className="border-b hairline">
      <Container className="pb-12 pt-8 sm:pb-16 sm:pt-10">
        {crumbs}
        <div className="mt-8 max-w-3xl">
          {eyebrow && <p className="eyebrow mb-4">{eyebrow}</p>}
          <h1 className="display text-[2.4rem] leading-[1.04] sm:text-[3.4rem]">{title}</h1>
          {lead && <p className="mt-5 text-lg leading-relaxed text-ink-2">{lead}</p>}
          {children}
        </div>
      </Container>
    </header>
  );
}

export function EmptyState({ title, body, action, motif }: { title: string; body: string; action?: ReactNode; motif?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-5 rounded-[var(--radius-xl)] border border-dashed border-sand bg-ivory p-8 sm:flex-row sm:items-center sm:p-10">
      {motif}
      <div className="max-w-xl">
        <h3 className="display text-2xl">{title}</h3>
        <p className="mt-2 leading-relaxed text-ink-2">{body}</p>
        {action && <div className="mt-5">{action}</div>}
      </div>
    </div>
  );
}
