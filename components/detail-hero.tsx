import type { ReactNode } from "react";
import Image from "next/image";
import { cn } from "@/lib/cn";

/**
 * Full-width, inset rounded photo hero for detail pages (events, professionals,
 * categories, towns). The title sits over the photo on a navy fade; an optional
 * saffron "stub" (date or price) sits top-start.
 */
export function DetailHero({
  media,
  eyebrow,
  title,
  summary,
  stub,
  children,
  className,
}: {
  /** An absolutely positioned image or Plate filling the frame. */
  media: ReactNode;
  eyebrow?: ReactNode;
  title: ReactNode;
  summary?: ReactNode;
  stub?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("relative", className)}>
      <div className="relative flex min-h-[460px] flex-col justify-end overflow-hidden bg-navy sm:min-h-[540px] lg:min-h-[620px]">
        {media}
        {/* Phones and tablets: text spans the width, so fade from the bottom. Large screens: fade only
            behind the text column, so the rest of the photograph stays clear. */}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,13,34,0.35)_0%,transparent_30%,rgba(7,13,34,0.9)_75%)] lg:hidden" aria-hidden />
        <div className="absolute inset-0 hidden bg-[linear-gradient(90deg,rgba(7,13,34,0.9)_0%,rgba(7,13,34,0.78)_34%,rgba(7,13,34,0.3)_56%,transparent_72%)] lg:block" aria-hidden />
        {stub && <div className="absolute start-5 top-5 sm:start-8 sm:top-8">{stub}</div>}
        <div className={cn("relative p-6 sm:p-10 lg:p-14", stub ? "pt-48 sm:pt-52" : "pt-40")}>
          {eyebrow && <div className="flex flex-wrap items-center gap-2">{eyebrow}</div>}
          <h1 className="display caps mt-4 max-w-4xl text-[2rem] leading-[1.02] text-white [overflow-wrap:normal] min-[400px]:text-[2.6rem] sm:text-[4rem] lg:max-w-[60%] lg:text-[3.5rem] xl:text-[4.5rem] 2xl:text-[5rem]">{title}</h1>
          {summary && <p className="mt-4 max-w-2xl text-base lg:max-w-[40%] leading-relaxed text-white/85 sm:text-lg">{summary}</p>}
          {children}
        </div>
      </div>
    </section>
  );
}

/** Saffron ticket-stub badge: small mono label over a big serif value. */
export function Stub({ top, big, bottom, compact }: { top: string; big: string; bottom?: string; compact?: boolean }) {
  return (
    <div className="grid min-w-[92px] place-items-center bg-apricot px-4 py-3 text-center text-navy">
      <span className="text-[0.68rem] font-semibold uppercase tracking-[0.14em]">{top}</span>
      <span className={cn("display leading-none", compact ? "my-1 text-[1.7rem]" : "text-[2.6rem]")}>{big}</span>
      {bottom && <span className="text-[0.68rem] font-semibold uppercase tracking-[0.14em]">{bottom}</span>}
    </div>
  );
}

/** Section heading in display caps. `n` is kept for callers but no longer shown. */
export function SectionTitle({ id, children, dark }: { n?: string; id?: string; children: ReactNode; dark?: boolean }) {
  return <h2 id={id} className={cn("display caps text-[1.6rem] leading-none min-[400px]:text-[2rem] sm:text-[2.4rem]", dark && "text-white")}>{children}</h2>;
}

/** Thumbnails for the remaining uploaded photos once the first is used as the hero. */
export function Thumbs({ photos }: { photos: { src: string; alt: string }[] }) {
  if (!photos.length) return null;
  return (
    <ul className="grid grid-cols-4 gap-3 sm:grid-cols-6">
      {photos.slice(0, 12).map((p) => (
        <li key={p.src} className="relative aspect-square overflow-hidden bg-navy">
          <a href={p.src} target="_blank" rel="noopener"><Image src={p.src} alt={p.alt} fill sizes="140px" className="object-cover" /></a>
        </li>
      ))}
    </ul>
  );
}
