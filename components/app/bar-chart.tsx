"use client";

import { useId, useState } from "react";
import { formatMoney } from "@/lib/money";

/**
 * Single-series bar chart: thin navy bars rounded at the data end, a recessive grid,
 * a tooltip per bar on hover and keyboard focus, and the same numbers as a table.
 */
export type ChartFormat = "kes" | "count";
const FORMATS: Record<ChartFormat, (n: number) => string> = {
  kes: (n) => formatMoney({ amount: Math.round(n), currency: "KES" }, "en"),
  count: (n) => Math.round(n).toLocaleString("en-GB"),
};
const AXIS: Record<ChartFormat, (n: number) => string> = {
  kes: (n) => formatMoney({ amount: Math.round(n), currency: "KES" }, "en", { compact: true }),
  count: (n) => new Intl.NumberFormat("en-GB", { notation: "compact" }).format(n),
};

export function BarChart({ title, data, format: kind, height = 180, cumulative }: {
  title: string; data: { label: string; short: string; value: number }[]; format: ChartFormat; height?: number; cumulative?: boolean;
}) {
  const format = FORMATS[kind];
  const axis = AXIS[kind];
  const id = useId();
  const [hover, setHover] = useState<number | null>(null);
  const values = cumulative ? data.reduce<number[]>((a, d) => [...a, (a.at(-1) ?? 0) + d.value], []) : data.map((d) => d.value);
  const max = Math.max(0, ...values);
  const top = niceCeil(max);
  const W = 480, H = height, padL = 56, padT = 12, padB = 22, plotH = H - padB - padT;
  const slot = (W - padL) / Math.max(1, data.length);
  const barW = Math.max(4, Math.min(28, slot - 6));
  const y = (v: number) => padT + plotH - (top ? (v / top) * plotH : 0);
  const every = Math.ceil(data.length / 12);
  const empty = max === 0;
  return (
    <figure className="relative">
      <figcaption className="mb-3 flex items-baseline justify-between gap-4">
        <span className="font-semibold text-navy">{title}</span>
        <span className="text-xs text-ink-3">{empty ? "No activity yet" : `Highest: ${format(max)}`}</span>
      </figcaption>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="group" aria-labelledby={`${id}-t`}>
          <title id={`${id}-t`}>{`${title}. ${data.length} bars; the table below lists every value.`}</title>
          {[0, 0.5, 1].map((f) => (
            <g key={f}>
              <line x1={padL} x2={W} y1={y(top * f)} y2={y(top * f)} stroke="currentColor" className="text-sand" strokeWidth={1} />
              {(f === 0 || (top > 0 && (kind !== "count" || Number.isInteger(top * f)))) && <text x={padL - 8} y={y(top * f) + 4} textAnchor="end" className="fill-ink-3 text-[11px]">{axis(top * f)}</text>}
            </g>
          ))}
          {values.map((v, i) => {
            const x = padL + i * slot + (slot - barW) / 2;
            const h = Math.max(v > 0 ? 2 : 0, y(0) - y(v));
            const r = Math.min(4, barW / 2, h);
            return (
              <g key={data[i]!.label}>
                {h > 0 && <path d={roundedTop(x, y(0) - h, barW, h, r)} className={hover === i ? "fill-navy" : "fill-navy/85"} />}
                <rect x={padL + i * slot} y={0} width={slot} height={H} fill="transparent" tabIndex={0} role="img" aria-label={`${data[i]!.label}: ${format(v)}`}
                  onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} className="outline-none focus-visible:stroke-apricot focus-visible:stroke-2" />
                {i % every === 0 && <text x={padL + i * slot + slot / 2} y={H - 6} textAnchor="middle" className="fill-ink-3 text-[11px]">{data[i]!.short}</text>}
              </g>
            );
          })}
        </svg>
        {hover !== null && (
          <div role="status" className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 whitespace-nowrap border border-sand bg-white px-3 py-2 text-sm shadow-sm"
            style={{ left: `${((padL + (hover + 0.5) * slot) / W) * 100}%` }}>
            <strong className="block text-navy">{format(values[hover]!)}</strong>
            <span className="text-ink-3">{data[hover]!.label}{cumulative ? " (to date)" : ""}</span>
          </div>
        )}
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-ink-3">Show as a table</summary>
        <table className="mt-2 w-full text-start">
          <thead><tr className="text-ink-3"><th scope="col" className="py-1 text-start font-medium">Period</th><th scope="col" className="py-1 text-end font-medium">{cumulative ? "To date" : "Value"}</th></tr></thead>
          <tbody>{data.map((d, i) => <tr key={d.label} className="border-t border-sand"><td className="py-1">{d.label}</td><td className="py-1 text-end tabular-nums">{format(values[i]!)}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}

function roundedTop(x: number, y: number, w: number, h: number, r: number) {
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`;
}

function niceCeil(v: number) {
  if (v <= 0) return 0;
  const p = 10 ** Math.floor(Math.log10(v));
  const f = v / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
}
