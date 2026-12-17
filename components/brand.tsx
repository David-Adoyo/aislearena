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

/** Stacked logo block used in the header: a white tile with the uppercase name. */
export function LogoBlock({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex flex-col justify-center rounded-[14px] bg-white px-3 py-2.5 font-sans font-extrabold uppercase leading-[0.95] text-navy shadow-sm", className)} dir="ltr">
      <span className="text-[1.15em]">Aisle</span>
      <span className="flex items-center gap-1 text-[1.15em]">
        <Ampersand className="h-[0.8em] w-auto text-burgundy" />
        Arena
      </span>
      <span className="sr-only">Aisle &amp; Arena</span>
    </span>
  );
}
