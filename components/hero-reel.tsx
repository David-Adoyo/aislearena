"use client";

import { useEffect, useRef, useState } from "react";
import type { HeroClip } from "@/config/hero-videos";
import { cn } from "@/lib/cn";

/**
 * Plays the hero clips one after another with a soft cross-fade. Muted, inline and decorative
 * (the hero text carries the meaning). People who ask for reduced motion, or are on a data
 * saver, see the first clip's still poster instead.
 */
export function HeroReel({ clips, locale }: { clips: HeroClip[]; locale: "en" | "sw" }) {
  const [active, setActive] = useState(0);
  const [still, setStill] = useState(false);
  const refs = useRef<(HTMLVideoElement | null)[]>([]);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    setStill(Boolean(reduce || saver));
  }, []);

  useEffect(() => {
    if (still) return;
    const v = refs.current[active];
    if (!v) return;
    v.currentTime = 0;
    v.play().catch(() => setStill(true));
    // Each clip gets six seconds, then the next one fades in.
    const timer = setTimeout(() => setActive((i) => (i + 1) % clips.length), 6000);
    return () => { clearTimeout(timer); v.pause(); };
  }, [active, still, clips.length]);

  if (!clips.length) return null;
  return (
    <div className="absolute inset-0" aria-hidden>
      {clips.map((c, i) => (
        <video
          key={c.src}
          ref={(el) => { refs.current[i] = el; }}
          className={cn("absolute inset-0 h-full w-full object-cover transition-opacity duration-[1200ms]", i === active ? "opacity-100" : "opacity-0")}
          src={still && i !== 0 ? undefined : c.src}
          poster={c.poster}
          muted
          loop
          playsInline
          preload={i === 0 ? "auto" : "metadata"}
        />
      ))}
      <p className="absolute bottom-4 end-5 z-10 hidden rounded-full bg-navy/60 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-white/85 backdrop-blur-sm sm:block">
        {clips[active]?.label[locale]}
      </p>
    </div>
  );
}
