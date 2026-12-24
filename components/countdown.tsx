"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

type Labels = { days: string; hours: string; minutes: string; live: string; label: string };

function parts(target: number, now: number) {
  const ms = Math.max(0, target - now);
  const m = Math.floor(ms / 60_000);
  return { d: Math.floor(m / 1440), h: Math.floor((m % 1440) / 60), m: m % 60, done: ms === 0 };
}

/**
 * Days, hours and minutes to an event's start. The server renders the count at render time and
 * the browser takes over straight away, ticking once a minute (on the minute).
 */
export function Countdown({ to, labels, renderedAt, tone = "dark", className }: { to: string; labels: Labels; renderedAt: number; tone?: "dark" | "light"; className?: string }) {
  const target = new Date(to).getTime();
  const [now, setNow] = useState(renderedAt);
  useEffect(() => {
    setNow(Date.now());
    let id: ReturnType<typeof setInterval> | undefined;
    const first = setTimeout(() => {
      setNow(Date.now());
      id = setInterval(() => setNow(Date.now()), 60_000);
    }, 60_000 - (Date.now() % 60_000));
    return () => { clearTimeout(first); if (id) clearInterval(id); };
  }, []);
  const p = parts(target, now);
  const box = tone === "dark" ? "bg-navy/80 text-white ring-1 ring-white/25 backdrop-blur-sm" : "bg-white text-navy ring-1 ring-navy/15";
  if (p.done) {
    return <p className={cn("inline-flex items-center gap-2 rounded-full bg-apricot px-3 py-1 text-xs font-bold uppercase tracking-wider text-navy", className)}><span className="live-dot" aria-hidden />{labels.live}</p>;
  }
  const units: [number, string][] = [[p.d, labels.days], [p.h, labels.hours], [p.m, labels.minutes]];
  return (
    <p className={cn("flex items-stretch gap-1.5", className)}>
      <span className="sr-only" suppressHydrationWarning>{`${labels.label}: ${units.map(([n, u]) => `${n} ${u}`).join(", ")}`}</span>
      {units.map(([n, u]) => (
        <span key={u} className={cn("flex min-w-[3.1rem] flex-col items-center rounded-md px-2 py-1 leading-none", box)} aria-hidden>
          <span className="tabular text-lg font-bold" suppressHydrationWarning>{String(n).padStart(2, "0")}</span>
          <span className="mt-1 text-[0.62rem] font-semibold uppercase tracking-[0.12em] opacity-80">{u}</span>
        </span>
      ))}
    </p>
  );
}
