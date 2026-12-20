"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

/** Sticky white bar (Kümmerlein-style): logo left, a few actions and the menu pill right. */
export function HeaderShell({ children }: { children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className={cn("sticky top-0 z-40 w-full border-b bg-white/90 text-navy backdrop-blur-xl transition-colors duration-300", scrolled ? "border-navy/10" : "border-transparent")}>
      {children}
    </header>
  );
}

const KEY = "aa_announce_v1";
/** Small floating card in the corner, closable and remembered. */
export function PromoCard({ text, cta, href, close }: { text: string; cta: string; href: string; close: string }) {
  const [hidden, setHidden] = useState(true);
  const pathname = usePathname();
  // Homepage only: on inner pages it would cover ticket and quote buttons.
  const isHome = /^\/(?:[a-z]{2})?\/?$/.test(pathname ?? "");
  useEffect(() => {
    setHidden(localStorage.getItem(KEY) === "1");
  }, []);
  if (hidden || !isHome) return null;
  const dismiss = () => { localStorage.setItem(KEY, "1"); setHidden(true); };
  return (
    <aside className="fixed bottom-4 start-4 sm:start-auto sm:end-4 z-50 w-[min(20rem,calc(100vw-2rem))] rounded-[24px] bg-white p-5 text-navy shadow-[0_24px_70px_-10px_rgba(42,6,54,0.45)] ring-1 ring-navy/10">
      <button type="button" onClick={dismiss} className="absolute end-3 top-3 rounded-full p-1.5 text-navy/50 hover:bg-navy/5 hover:text-navy" aria-label={close}>
        <X className="h-4 w-4" aria-hidden />
      </button>
      <span className="inline-flex rounded-full bg-apricot px-2.5 py-0.5 text-[0.7rem] font-semibold">New</span>
      <p className="display mt-3 pe-6 text-lg leading-snug">{text}</p>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-dashed border-navy/15 pt-4">
        <Link href={href} onClick={dismiss} className="text-sm font-medium underline underline-offset-4">{cta}</Link>
        <button type="button" onClick={dismiss} className="h-8 rounded-full bg-navy px-4 text-xs font-medium text-white hover:bg-navy-2">Got it</button>
      </div>
    </aside>
  );
}

/** Cycles through words with a soft slide; shows the first word only for reduced-motion users. */
export function RotatingWord({ words, className }: { words: string[]; className?: string }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || words.length < 2) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % words.length), 2200);
    return () => window.clearInterval(id);
  }, [words.length]);
  return (
    <span className={cn("relative inline-grid overflow-hidden align-bottom", className)} aria-live="off">
      <span key={i} className="rotate-in col-start-1 row-start-1 whitespace-nowrap">{words[i]}</span>
    </span>
  );
}

/** Slim navy ribbon above the header with the founding offer, scrolling slowly. */
export function TopRibbon({ text, cta, href }: { text: string; cta: string; href: string }) {
  const item = (k: number) => (
    <li key={k} className="flex items-center gap-6 whitespace-nowrap pe-6" aria-hidden={k > 0 || undefined}>
      <span className="text-apricot" aria-hidden>✦</span>
      <span>{text}</span>
      <Link href={href} tabIndex={k > 0 ? -1 : undefined} className="font-mono text-[0.7rem] uppercase tracking-[0.08em] text-apricot underline underline-offset-4">{cta}</Link>
    </li>
  );
  return (
    <div className="overflow-hidden bg-navy py-2 text-[0.8rem] text-white" dir="ltr">
      <ul className="marquee flex w-max">{[0, 1, 2, 3, 4, 5].map(item)}</ul>
    </div>
  );
}
