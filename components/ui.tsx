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

type SectionTone = "ivory" | "apricot" | "champagne" | "charcoal" | "navy" | "peach";
export function Section({ className, children, tone = "apricot", id, labelledBy }: { className?: string; children: ReactNode; tone?: SectionTone; id?: string; labelledBy?: string }) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cn(
        "py-16 sm:py-24",
        tone === "champagne" && "bg-champagne",
        tone === "ivory" && "bg-ivory",
        (tone === "charcoal" || tone === "navy") && "on-dark bg-night text-white",
        tone === "peach" && "bg-apricot text-navy",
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
        {eyebrow && <p className={cn("eyebrow mb-3", dark && "!text-apricot")}>{eyebrow}</p>}
        <h2 id={id} className={cn("display text-[1.9rem] leading-[1.08] sm:text-[2.6rem]", dark ? "text-white" : "text-navy")}>
          {title}
        </h2>
        {lead && <p className={cn("mt-3 text-base leading-relaxed sm:text-lg", dark ? "text-white/80" : "text-ink-2")}>{lead}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

type ButtonVariant = "primary" | "secondary" | "ghost" | "gold" | "light";
const buttonStyles: Record<ButtonVariant, string> = {
  primary: "bg-navy text-white hover:bg-navy-2",
  secondary: "bg-navy/[0.06] text-navy hover:bg-navy/[0.12]",
  ghost: "text-charcoal underline-offset-4 hover:underline",
  gold: "bg-apricot text-navy hover:bg-apricot-2",
  light: "bg-white/10 text-white ring-1 ring-inset ring-white/15 hover:bg-white/20",
};

export function buttonClass(variant: ButtonVariant = "primary", size: "md" | "lg" | "sm" = "md") {
  return cn(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50",
    size === "lg" && "h-12 px-6 text-[0.95rem]",
    size === "md" && "h-10 px-5 text-sm",
    size === "sm" && "h-9 px-4 text-[0.82rem]",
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
    <Link href={href} className={cn("group inline-flex h-10 items-center gap-1.5 rounded-full bg-navy/[0.06] px-4 text-sm font-medium text-navy transition-colors hover:bg-navy/[0.12]", className)}>
      <span>{children}</span>
      <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden />
    </Link>
  );
}

export function Badge({ children, tone = "neutral", className }: { children: ReactNode; tone?: "neutral" | "sample" | "success" | "warning" | "error" | "dark"; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.72rem] font-semibold",
        tone === "neutral" && "bg-champagne text-navy",
        tone === "sample" && "bg-night/60 text-white ring-1 ring-white/30 backdrop-blur-sm",
        tone === "success" && "bg-success/10 text-success",
        tone === "warning" && "bg-warning/10 text-warning",
        tone === "error" && "bg-error/10 text-error",
        tone === "dark" && "bg-apricot text-navy",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Breadcrumbs({ items, label = "Breadcrumb" }: { items: { name: string; href?: string }[]; label?: string }) {
  return (
    <nav aria-label={label} className="text-[0.82rem] font-medium text-ink-3">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight className="h-3 w-3 text-navy/50 rtl:rotate-180" aria-hidden />}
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
    <header className="px-3 pt-2 sm:px-5">
      <div className="relative overflow-hidden rounded-[30px] bg-mist sm:rounded-[40px]">
        <div aria-hidden className="pointer-events-none absolute -end-16 -top-16 h-64 w-64 rounded-full bg-apricot sm:-end-10 sm:-top-10 sm:h-80 sm:w-80" />
        <svg aria-hidden viewBox="0 0 24 24" className="spin-slow pointer-events-none absolute end-10 top-10 hidden h-16 w-16 text-navy sm:block sm:end-24 sm:top-20">
          <path d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0 Z" fill="currentColor" />
        </svg>
        <Container className="relative pb-12 pt-8 sm:pb-16 sm:pt-10">
          {crumbs}
          <div className="mt-8 max-w-3xl">
            {eyebrow && <p className="eyebrow mb-4 !text-navy">{eyebrow}</p>}
            <h1 className="display text-[2.5rem] leading-[1.02] sm:text-[4rem]">{title}</h1>
            {lead && <p className="mt-5 text-lg leading-relaxed text-ink-2">{lead}</p>}
            {children}
          </div>
        </Container>
      </div>
    </header>
  );
}

export function EmptyState({ title, body, action, motif }: { title: string; body: string; action?: ReactNode; motif?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-5 rounded-[var(--radius-xl)] border border-navy/10 bg-ivory p-8 sm:flex-row sm:items-center sm:p-10">
      {motif}
      <div className="max-w-xl">
        <h3 className="display text-2xl">{title}</h3>
        <p className="mt-2 leading-relaxed text-ink-2">{body}</p>
        {action && <div className="mt-5">{action}</div>}
      </div>
    </div>
  );
}
