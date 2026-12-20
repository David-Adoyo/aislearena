import { cn } from "@/lib/cn";

/**
 * Brand flair: small, repeatable pieces that give the site its Kenyan-celebration
 * personality while staying inside the navy and apricot palette.
 */

/** A kanga-inspired border strip: triangles and dots, repeated. Decorative only. */
export function KangaBorder({ tone = "navy", className }: { tone?: "navy" | "apricot"; className?: string }) {
  const fg = tone === "navy" ? "#f6b72f" : "#0E1A3B";
  const bg = tone === "navy" ? "#0E1A3B" : "#f6b72f";
  const tile = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="24" viewBox="0 0 48 24">` +
      `<rect width="48" height="24" fill="${bg}"/>` +
      `<path d="M0 24 L12 6 L24 24 Z" fill="${fg}"/>` +
      `<path d="M24 0 L36 18 L48 0 Z" fill="${fg}" opacity="0.55"/>` +
      `<circle cx="36" cy="21" r="2" fill="${fg}"/><circle cx="12" cy="2.5" r="2" fill="${fg}" opacity="0.55"/>` +
      `</svg>`,
  );
  return <div aria-hidden className={cn("h-6 w-full bg-repeat-x", className)} style={{ backgroundImage: `url("data:image/svg+xml,${tile}")` }} />;
}

/** A round sticker with text running around its edge and a slow spin. */
/** Pass a position (e.g. "absolute …") in className; the sticker sets none itself. */
export function Sticker({ text, className, tone = "apricot", children }: { text: string; className?: string; tone?: "apricot" | "navy" | "white"; children?: React.ReactNode }) {
  const tones = { apricot: "bg-apricot text-navy", navy: "bg-navy text-apricot", white: "bg-white text-navy" };
  const id = `sticker-${text.length}-${tone}`;
  return (
    <div aria-hidden className={cn("grid aspect-square place-items-center rounded-full shadow-[0_18px_40px_-12px_rgba(7,13,34,0.45)]", tones[tone], className)}>
      <svg viewBox="0 0 200 200" className="spin-slow absolute inset-0 h-full w-full">
        <defs><path id={id} d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0" /></defs>
        <text className="fill-current font-mono text-[17px] uppercase tracking-[0.28em]"><textPath href={`#${id}`}>{text}</textPath></text>
      </svg>
      <span className="relative">{children}</span>
    </div>
  );
}

/** A big, slow ribbon of words separated by stars. */
export function WordRibbon({ words, tone = "navy", className, reverse }: { words: string[]; tone?: "navy" | "apricot"; className?: string; reverse?: boolean }) {
  const list = [...words, ...words];
  return (
    <div aria-hidden className={cn("flex overflow-hidden py-6 sm:py-8", tone === "navy" ? "bg-navy text-apricot" : "bg-apricot text-navy", className)} dir="ltr">
      <ul className={cn("flex shrink-0 items-center gap-8 pe-8 sm:gap-12 sm:pe-12", reverse ? "marquee-rev" : "marquee")}>
        {list.map((w, i) => (
          <li key={i} className="flex items-center gap-8 whitespace-nowrap sm:gap-12">
            <span className="script text-[2.6rem] leading-none sm:text-[4.2rem]">{w}</span>
            <Star className="h-6 w-6 shrink-0 sm:h-8 sm:w-8" />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Star({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <path d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0 Z" fill="currentColor" />
    </svg>
  );
}
