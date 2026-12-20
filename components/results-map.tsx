"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

export type MapPoint = { slug: string; name: string; lat: number; lng: number; services: number; events: number; href: string };

/**
 * Results grouped by city on an OpenStreetMap base map. Listings are placed at their
 * city, not their street address — we only show exact addresses once a booking exists.
 */
export function ResultsMap({ points, labels }: { points: MapPoint[]; labels: { services: string; events: string; show: string } }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let map: import("leaflet").Map | undefined;
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !el.current) return;
      map = L.map(el.current, { scrollWheelZoom: false, worldCopyJump: true });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 12, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      const bounds: [number, number][] = [];
      for (const p of points) {
        const total = p.services + p.events;
        const icon = L.divIcon({
          className: "",
          html: `<span style="display:grid;place-items:center;width:${28 + Math.min(total, 30)}px;height:${28 + Math.min(total, 30)}px;border-radius:9999px;background:#0e1a3b;color:#fff;font:800 12px/1 Rubik,sans-serif;border:3px solid #f6b72f">${total}</span>`,
          iconSize: [28 + Math.min(total, 30), 28 + Math.min(total, 30)],
        });
        const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
        L.marker([p.lat, p.lng], { icon, title: p.name, keyboard: true })
          .bindPopup(`<strong>${esc(p.name)}</strong><br>${p.services} ${esc(labels.services)} · ${p.events} ${esc(labels.events)}<br><a href="${esc(p.href)}">${esc(labels.show)}</a>`)
          .addTo(map);
        bounds.push([p.lat, p.lng]);
      }
      if (bounds.length === 1) map.setView(bounds[0]!, 9);
      else if (bounds.length) map.fitBounds(bounds, { padding: [40, 40], maxZoom: 9 });
      else map.setView([10, 20], 2);
    })();
    return () => { cancelled = true; map?.remove(); };
  }, [points, labels]);
  return <div ref={el} className="h-[520px] w-full overflow-hidden rounded-[var(--radius-lg)] border border-sand bg-champagne" role="region" aria-label="Map of results by city" />;
}
