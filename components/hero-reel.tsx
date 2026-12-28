"use client";

import { useEffect, useRef, useState } from "react";
import type { HeroClip } from "@/config/hero-videos";
import { cn } from "@/lib/cn";

/** WebP stills made from each clip's poster: 800px for phones, 1280px for larger screens. */
const still = (c: HeroClip, w: 800 | 1280) => c.poster.replace(/\.jpg$/, `-${w}.webp`);

/**
 * Plays the hero clips one after another with a soft cross-fade. Muted, inline and decorative
 * (the hero text carries the meaning).
 *
 * Speed matters here because the hero is the largest thing on the first screen: the first
 * clip's still is a plain, high-priority image drawn straight from the HTML, and no video is
 * fetched until the page has finished loading. After that only the clip on screen and the
 * next one are attached. People who ask for reduced motion, or are on a data saver, keep the
 * still.
 */
export function HeroReel({ clips, locale }: { clips: HeroClip[]; locale: "en" | "sw" }) {
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const refs = useRef<(HTMLVideoElement | null)[]>([]);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (reduce || saver) return;
    const start = () => {
      const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
      if (idle) idle(() => setReady(true), { timeout: 2500 });
      else setTimeout(() => setReady(true), 1200);
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => window.removeEventListener("load", start);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const v = refs.current[active];
    if (!v) return;
    v.currentTime = 0;
    v.play().then(() => setPlaying(true)).catch(() => setReady(false));
    // Each clip gets nine seconds, then the next one fades in slowly.
    const timer = setTimeout(() => setActive((i) => (i + 1) % clips.length), 9000);
    return () => { clearTimeout(timer); v.pause(); };
  }, [active, ready, clips.length]);

  if (!clips.length) return null;
  const first = clips[0]!;
  const next = (active + 1) % clips.length;
  return (
    <div className="absolute inset-0" aria-hidden>
      {/* The first frame, drawn from the HTML with high priority: this is what the page waits on. */}
      <img
        src={still(first, 1280)}
        srcSet={`${still(first, 800)} 800w, ${still(first, 1280)} 1280w`}
        sizes="100vw"
        alt=""
        fetchPriority="high"
        decoding="async"
        width={1280}
        height={720}
        className={cn("absolute inset-0 h-full w-full object-cover transition-opacity duration-[1800ms]", playing ? "opacity-0" : "opacity-100")}
      />
      {ready && clips.map((c, i) => (
        <video
          key={c.src}
          ref={(el) => { refs.current[i] = el; }}
          className={cn("absolute inset-0 h-full w-full object-cover transition-opacity duration-[1800ms]", playing && i === active ? "opacity-100" : "opacity-0")}
          src={i === active || i === next ? c.src : undefined}
          poster={i === active ? undefined : still(c, 800)}
          muted
          loop
          playsInline
          preload={i === active ? "auto" : "none"}
        />
      ))}
      <p className="absolute bottom-4 end-5 z-10 hidden rounded-full bg-navy/60 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-white/85 backdrop-blur-sm sm:block">
        {clips[active]?.label[locale]}
      </p>
    </div>
  );
}
