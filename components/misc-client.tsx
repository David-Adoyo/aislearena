"use client";

import * as React from "react";
import { useId, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, CalendarPlus, Check, Share2 } from "lucide-react";
import { useCountry } from "@/lib/market-client";
import { cn } from "@/lib/cn";

export function Tabs({ tabs, label }: { tabs: { key: string; label: string; content: ReactNode }[]; label: string }) {
  const [active, setActive] = useState(tabs[0]!.key);
  const id = useId();
  function onKey(e: React.KeyboardEvent, i: number) {
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    const rtl = document.documentElement.dir === "rtl";
    const next = tabs[(i + (rtl ? -dir : dir) + tabs.length) % tabs.length]!;
    setActive(next.key);
    document.getElementById(`${id}-${next.key}`)?.focus();
  }
  return (
    <div>
      <div role="tablist" aria-label={label} className="inline-flex flex-wrap gap-2">
        {tabs.map((t, i) => (
          <button
            key={t.key}
            id={`${id}-${t.key}`}
            role="tab"
            type="button"
            aria-selected={active === t.key}
            aria-controls={`${id}-p-${t.key}`}
            tabIndex={active === t.key ? 0 : -1}
            onKeyDown={(e) => onKey(e, i)}
            onClick={() => setActive(t.key)}
            className={cn("rounded-xl border-2 border-navy px-5 py-2.5 text-sm font-semibold transition-colors", active === t.key ? "bg-navy text-white" : "text-navy hover:bg-navy/10")}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.key} id={`${id}-p-${t.key}`} role="tabpanel" aria-labelledby={`${id}-${t.key}`} hidden={active !== t.key} className="mt-10">
          {t.content}
        </div>
      ))}
    </div>
  );
}

export function ShareButton({ title, label, copied }: { title: string; label: string; copied: string }) {
  const [done, setDone] = useState(false);
  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try { await navigator.share({ title, url }); } catch {}
      return;
    }
    await navigator.clipboard.writeText(url);
    setDone(true);
    setTimeout(() => setDone(false), 2000);
  }
  return (
    <button type="button" onClick={share} className="inline-flex h-10 items-center gap-2 rounded-xl border-2 border-navy px-4 text-sm font-medium hover:bg-navy hover:text-white">
      {done ? <Check className="h-4 w-4 text-success" aria-hidden /> : <Share2 className="h-4 w-4" aria-hidden />}
      <span aria-live="polite">{done ? copied : label}</span>
    </button>
  );
}

export function AddToCalendar({ title, start, end, location, description, label }: { title: string; start: string; end: string; location: string; description: string; label: string }) {
  const stamp = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const esc = (s: string) => s.replace(/[\\;,]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Aisle & Arena//Events//EN", "BEGIN:VEVENT",
    `UID:${stamp(start)}-${title.length}@aisleandarena.com`, `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`, `SUMMARY:${esc(title)}`, `LOCATION:${esc(location)}`, `DESCRIPTION:${esc(description)}`,
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  return (
    <a href={`data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`} download={`${title.replace(/[^\w]+/g, "-").toLowerCase()}.ics`} className="inline-flex h-10 items-center gap-2 rounded-xl border-2 border-navy px-4 text-sm font-medium hover:bg-navy hover:text-white">
      <CalendarPlus className="h-4 w-4" aria-hidden />
      {label}
    </a>
  );
}

/** Re-orders server-rendered event cards so the visitor's country comes first, without changing crawlable HTML. */
export function NearYouFilter({ items, labels }: { items: { country: string; node: ReactNode; key: string }[]; labels: { nearYou: string; all: string } }) {
  const country = useCountry();
  const [mode, setMode] = useState<"all" | "near">("all");
  const hasNear = !!country && items.some((i) => i.country === country);
  const shown = mode === "near" && hasNear ? items.filter((i) => i.country === country) : items;
  return (
    <div>
      {hasNear && (
        <div className="mb-8 inline-flex gap-2" role="group">
          {(["all", "near"] as const).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={cn("rounded-xl border-2 border-navy px-4 py-2 text-sm font-semibold", mode === m ? "bg-navy text-white" : "text-ink-2")}>
              {m === "all" ? labels.all : labels.nearYou}
            </button>
          ))}
        </div>
      )}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{shown.map((i) => <div key={i.key}>{i.node}</div>)}</div>
    </div>
  );
}

/** Horizontal snap carousel with arrow controls (gallery style). RTL-aware. */
export function Carousel({ children, label, prev = "Previous", next = "Next", wide }: { children: React.ReactNode; label: string; prev?: string; next?: string; wide?: boolean }) {
  const ref = React.useRef<HTMLUListElement>(null);
  const move = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    el.scrollBy({ left: dir * (rtl ? -1 : 1) * el.clientWidth * 0.8, behavior: "smooth" });
  };
  return (
    <div>
      <ul ref={ref} aria-label={label} className="scrollbar-none -mx-5 flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-px-5 px-5 pb-2 sm:-mx-8 sm:scroll-px-8 sm:px-8 lg:-mx-10 lg:scroll-px-10 lg:px-10">
        {React.Children.map(children, (child) => (
          <li className={wide ? "w-[88%] shrink-0 snap-start sm:w-[70%] lg:w-[min(58%,760px)]" : "w-[78%] shrink-0 snap-start sm:w-[44%] lg:w-[calc((100%-4.5rem)/4)]"}>{child}</li>
        ))}
      </ul>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={() => move(-1)} aria-label={prev} className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-current/[0.08] hover:bg-current/15">
          <ArrowLeft className="h-5 w-5 rtl:rotate-180" aria-hidden />
        </button>
        <button type="button" onClick={() => move(1)} aria-label={next} className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-current/[0.08] hover:bg-current/15">
          <ArrowRight className="h-5 w-5 rtl:rotate-180" aria-hidden />
        </button>
      </div>
    </div>
  );
}
