"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { locales } from "@/i18n/config";
import { cn } from "@/lib/cn";

/** Homepages get a transparent header over the hero photo; every other page a solid navy bar. */
export function HeaderShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/";
  const isHome = pathname === "/" || locales.some((l) => pathname === `/${l}`);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header
      className={cn(
        "on-dark z-40 w-full text-white transition-colors duration-300",
        isHome ? "absolute inset-x-0" : "sticky top-0 bg-navy",
        isHome && scrolled && "lg:fixed lg:top-0 lg:bg-navy/95 lg:backdrop-blur",
      )}
      data-home={isHome || undefined}
    >
      {children}
    </header>
  );
}

const KEY = "aa_announce_v1";
export function AnnouncementBar({ text, cta, href, close }: { text: string; cta: string; href: string; close: string }) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (localStorage.getItem(KEY) === "1") setHidden(true);
  }, []);
  if (hidden) return null;
  return (
    <div className="on-dark relative z-50 bg-burgundy text-white">
      <div className="flex min-h-11 items-center gap-4 px-4 py-2 text-sm sm:px-5">
        <p className="flex-1">
          {text}{" "}
          <Link href={href} className="font-bold uppercase underline underline-offset-4 hover:text-apricot">{cta}</Link>
        </p>
        <button type="button" onClick={() => { localStorage.setItem(KEY, "1"); setHidden(true); }} className="rounded-full p-1.5 hover:bg-white/10" aria-label={close}>
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>
    </div>
  );
}
