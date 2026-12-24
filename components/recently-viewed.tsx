"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

/** Recently viewed listings, kept on this device only (no tracking, nothing sent to the server). */
export type ViewedItem = { kind: "vendor" | "event"; slug: string; name: string; href: string; photo?: string };
const KEY = "aa.recent.v1";
const MAX = 8;

function read(): ViewedItem[] {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return Array.isArray(v) ? v.slice(0, MAX) : []; } catch { return []; }
}

export function RecordView({ item }: { item: ViewedItem }) {
  useEffect(() => {
    try {
      const list = [item, ...read().filter((x) => !(x.kind === item.kind && x.slug === item.slug))].slice(0, MAX);
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch { /* storage disabled */ }
  }, [item]);
  return null;
}

export function RecentlyViewed({ title, exclude, className = "" }: { title: string; exclude?: string; className?: string }) {
  const [items, setItems] = useState<ViewedItem[]>([]);
  useEffect(() => { setItems(read().filter((x) => x.slug !== exclude)); }, [exclude]);
  if (items.length === 0) return null;
  return (
    <section aria-label={title} className={className}>
      <h2 className="font-mono text-[0.75rem] uppercase tracking-[0.12em] text-ink-2">{title}</h2>
      <ul className="mt-3 flex gap-3 overflow-x-auto pb-2">
        {items.map((x) => (
          <li key={`${x.kind}:${x.slug}`} className="shrink-0">
            <Link href={x.href} className="flex w-56 items-center gap-3 bg-mist p-2 pe-4 ring-1 ring-navy/10 hover:bg-apricot">
              {x.photo ? <img src={x.photo} alt="" className="h-12 w-12 shrink-0 object-cover" loading="lazy" /> : <span className="h-12 w-12 shrink-0 bg-navy" aria-hidden />}
              <span className="line-clamp-2 text-sm font-semibold text-navy">{x.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
