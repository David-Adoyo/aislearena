import { cn } from "@/lib/cn";
import { LOGO_STROKE, MONOGRAM, WORDMARK } from "./logo-paths";

/**
 * Brand mark: a monoline saffron script "Aisle & Arena" on midnight navy (#0E1A3B), after the
 * owner's reference logo. Outlines live in ./logo-paths (Sacramento, OFL), so the mark
 * renders identically everywhere without loading a font.
 */

function ScriptPath({ d, viewBox, className, title }: { d: string; viewBox: string; className?: string; title?: string }) {
  return (
    <svg viewBox={viewBox} className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <path d={d} fill="currentColor" stroke="currentColor" strokeWidth={LOGO_STROKE} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/** The script wordmark on its own; colour comes from `currentColor`. */
export function Wordmark({ className, title }: { className?: string; title?: string }) {
  return <ScriptPath {...WORDMARK} className={cn("h-8 w-auto overflow-visible", className)} title={title} />;
}

/** The script "A" monogram; colour comes from `currentColor`. */
export function Monogram({ className, title }: { className?: string; title?: string }) {
  return <ScriptPath {...MONOGRAM} className={cn("h-8 w-auto overflow-visible", className)} title={title} />;
}

/** Navy rounded tile with the saffron "A" — favicon-style badge. */
export function MonogramBadge({ className }: { className?: string }) {
  return (
    <span className={cn("grid h-12 w-12 place-items-center rounded-[14px] bg-navy text-apricot", className)} aria-hidden>
      <Monogram className="h-[42%] w-auto" />
    </span>
  );
}

/** Header logo: the saffron script wordmark on a navy pill, in the style of the reference logo. */
export function LogoBlock({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex h-10 items-center rounded-full bg-navy px-4 text-apricot sm:h-11 sm:px-5", className)} dir="ltr">
      <Wordmark className="h-[19px] min-[360px]:h-[21px] sm:h-[26px]" />
      <span className="sr-only">Aisle &amp; Arena</span>
    </span>
  );
}
