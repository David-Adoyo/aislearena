import type { ReactNode } from "react";
import { ticketTheme } from "@/lib/ticket-theme";

/**
 * A ticket in the event's own branding (colours, cover band, logo, message). The lower half,
 * where the QR code goes, is always white so scanners read it in any colour scheme.
 */
export function TicketCard({ design, typeName, title, when, venue, logoAlt, badge, children }: {
  design: { bg: string | null; accent: string | null; message: string; showCover: boolean; logo: string | null; cover: string | null };
  typeName: ReactNode; title: ReactNode; when: string; venue: string; logoAlt: string; badge?: ReactNode; children: ReactNode;
}) {
  const t = ticketTheme(design.bg, design.accent);
  const cover = design.showCover && design.cover;
  return (
    <article className="overflow-hidden rounded-[var(--radius-lg)] bg-white ring-1 ring-line" style={{ color: t.fg }}>
      {cover && (
        <div className="relative h-28" style={{ background: t.bg }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/media/${design.cover}`} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0" style={{ background: `linear-gradient(to bottom, transparent 20%, ${t.bg})` }} />
        </div>
      )}
      <header className="p-5" style={{ background: t.bg }}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold tracking-wide"><span style={{ color: t.label }}>{typeName}</span>{badge && <span className="ms-2 inline-flex rounded-md bg-white [&>span]:!m-0 [&>span]:!border-0 [&>span]:!text-navy">{badge}</span>}</p>
            <h2 className="display mt-1 text-xl" style={{ color: t.fg }}>{title}</h2>
            <p className="mt-1 text-sm" style={{ color: t.muted }}>{when} · {venue}</p>
          </div>
          {design.logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/media/${design.logo}`} alt={logoAlt} className="h-14 w-14 shrink-0 rounded-lg bg-white object-contain p-1" />
          )}
        </div>
        {design.message && <p className="mt-3 text-sm font-semibold" style={{ color: t.fg }}>{design.message}</p>}
      </header>
      <div aria-hidden className="h-2" style={{ background: t.accent }} />
      <div className="bg-white p-5 text-ink">{children}</div>
    </article>
  );
}
