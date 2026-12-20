import type { ReactNode } from "react";
import Image from "next/image";
import { cn } from "@/lib/cn";
import { Star, Sticker } from "@/components/flair";

/**
 * Full-width, inset rounded photo hero for detail pages (events, professionals,
 * categories, towns). The title sits over the photo on a navy fade; an optional
 * saffron "stub" (date or price) sits top-start and a spinning sticker top-end.
 */
export function DetailHero({
  media,
  eyebrow,
  title,
  summary,
  stub,
  sticker,
  children,
  className,
}: {
  /** An absolutely positioned image or Plate filling the frame. */
  media: ReactNode;
  eyebrow?: ReactNode;
  title: ReactNode;
  summary?: ReactNode;
  stub?: ReactNode;
  sticker?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("relative px-3 pt-2 sm:px-5", className)}>
      <div className="relative flex min-h-[460px] flex-col justify-end overflow-hidden rounded-[30px] bg-navy sm:min-h-[540px] sm:rounded-[40px] lg:min-h-[600px]">
        {media}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,13,34,0.35)_0%,transparent_30%,rgba(7,13,34,0.9)_75%)]" aria-hidden />
        {stub && <div className="absolute start-5 top-5 sm:start-8 sm:top-8">{stub}</div>}
        <div className={cn("relative p-6 sm:p-10 lg:p-14", stub ? "pt-48 sm:pt-52" : "pt-40")}>
          {eyebrow && <div className="flex flex-wrap items-center gap-2">{eyebrow}</div>}
          <h1 className="display mt-4 max-w-4xl text-[2.6rem] leading-[1.02] text-white sm:text-[4rem] lg:text-[5rem]">{title}</h1>
          {summary && <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">{summary}</p>}
          {children}
        </div>
      </div>
      {sticker && (
        <Sticker text={sticker} className="wiggle absolute end-8 top-8 hidden w-32 md:grid lg:end-12 lg:top-10 lg:w-40">
          <Star className="h-9 w-9 text-navy" />
        </Sticker>
      )}
    </section>
  );
}

/** Saffron ticket-stub badge: small mono label over a big serif value. */
export function Stub({ top, big, bottom, compact }: { top: string; big: string; bottom?: string; compact?: boolean }) {
  return (
    <div className="grid min-w-[92px] place-items-center rounded-[22px] bg-apricot px-4 py-3 text-center text-navy shadow-[0_18px_40px_-14px_rgba(7,13,34,0.55)]">
      <span className="font-mono text-[0.68rem] uppercase tracking-[0.14em]">{top}</span>
      <span className={cn("display leading-none", compact ? "my-1 text-[1.7rem]" : "text-[2.6rem]")}>{big}</span>
      {bottom && <span className="font-mono text-[0.68rem] uppercase tracking-[0.14em]">{bottom}</span>}
    </div>
  );
}

/** Numbered section heading: a saffron mono index above a serif title. */
export function SectionTitle({ n, id, children, dark }: { n: string; id?: string; children: ReactNode; dark?: boolean }) {
  return (
    <div>
      <p className={cn("font-mono text-[0.72rem] uppercase tracking-[0.14em]", dark ? "text-apricot" : "text-apricot-deep")}>{n}</p>
      <h2 id={id} className={cn("display mt-2 text-[2rem] sm:text-[2.4rem]", dark && "text-white")}>{children}</h2>
    </div>
  );
}

/** Thumbnails for the remaining uploaded photos once the first is used as the hero. */
export function Thumbs({ photos }: { photos: { src: string; alt: string }[] }) {
  if (!photos.length) return null;
  return (
    <ul className="grid grid-cols-4 gap-3 sm:grid-cols-6">
      {photos.slice(0, 12).map((p) => (
        <li key={p.src} className="relative aspect-square overflow-hidden rounded-2xl bg-navy">
          <a href={p.src} target="_blank" rel="noopener"><Image src={p.src} alt={p.alt} fill sizes="140px" className="object-cover" /></a>
        </li>
      ))}
    </ul>
  );
}
