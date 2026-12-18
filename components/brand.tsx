import { cn } from "@/lib/cn";
import { AMP } from "./amp-path";

/** The ampersand monogram — app icon, favicon, avatar and QR watermark (B1a). */
export function Ampersand({ className, title }: { className?: string; title?: string }) {
  return (
    <svg viewBox={`0 0 ${AMP.w} ${AMP.h}`} className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <path d={AMP.d} fill="currentColor" />
    </svg>
  );
}

/** "Aisle & Arena" wordmark: Fraunces words with the gold signature ampersand. */
export function Wordmark({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  return (
    <span className={cn("inline-flex items-baseline gap-[0.18em] display leading-none whitespace-nowrap", tone === "dark" ? "text-charcoal" : "text-ivory", className)} dir="ltr">
      <span>Aisle</span>
      <Ampersand className={cn("h-[0.82em] w-auto self-center translate-y-[0.02em]", tone === "dark" ? "text-gold-text" : "text-gold")} />
      <span>Arena</span>
      <span className="sr-only">Aisle &amp; Arena</span>
    </span>
  );
}

/** Header logo: apricot monogram disc and the wordmark in the serif heading face. */
export function LogoBlock({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 whitespace-nowrap font-[family-name:var(--font-display)] text-[1.45rem] tracking-[-0.01em] text-navy", className)} dir="ltr">
      <span className="grid h-10 w-10 place-items-center rounded-full bg-apricot text-navy">
        <Ampersand className="h-[20px] w-auto" />
      </span>
      <span aria-hidden>Aisle &amp; Arena</span>
      <span className="sr-only">Aisle &amp; Arena</span>
    </span>
  );
}
