import Link from "next/link";
import { monthGrid, type DayState } from "@/lib/calendar";
import { cn } from "@/lib/cn";

const STYLE: Record<DayState, string> = {
  available: "bg-white text-navy",
  booked: "bg-navy text-white",
  blocked: "bg-navy/15 text-ink-3 line-through decoration-ink-3/60",
  tentative: "bg-apricot text-navy",
};

/** One month of availability. `detail` adds a small line under the day number (business view only). */
export function AvailabilityMonth({ y, m, states, today, locale, labels, detail, compact }: {
  y: number; m: number; states: Record<string, DayState>; today: string; locale: string;
  labels: Record<DayState, string>; detail?: Record<string, string>; compact?: boolean;
}) {
  const weeks = monthGrid(y, m);
  const fmtMonth = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 1)));
  const wd = Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }).format(new Date(Date.UTC(2027, 1, 1 + i))));
  const longDay = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  return (
    <table className="w-full table-fixed border-collapse text-center">
      <caption className="pb-3 text-start font-semibold text-navy">{fmtMonth}</caption>
      <thead><tr>{wd.map((d) => <th key={d} scope="col" className="pb-2 text-xs font-medium uppercase tracking-wide text-ink-3">{d}</th>)}</tr></thead>
      <tbody>
        {weeks.map((w, i) => (
          <tr key={i}>
            {w.map((d, j) => {
              if (!d) return <td key={j} />;
              const past = d < today;
              const s = past ? "available" : states[d] ?? "available";
              return (
                <td key={j} className="p-0.5">
                  <div className={cn("flex flex-col items-center justify-center border border-sand", compact ? "h-10" : "min-h-16 py-1.5", past ? "bg-white text-ink-3/50" : STYLE[s], d === today && "outline outline-2 -outline-offset-2 outline-apricot")}>
                    <span className={cn("tabular-nums", compact ? "text-sm" : "text-base font-semibold")}>{Number(d.slice(8))}</span>
                    <span className="sr-only">{`${longDay.format(new Date(`${d}T00:00:00Z`))}: ${past ? "" : labels[s]}`}</span>
                    {!compact && detail?.[d] && !past && <span className="mt-0.5 max-w-full truncate px-1 text-[0.65rem] leading-tight" aria-hidden>{detail[d]}</span>}
                  </div>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function AvailabilityLegend({ labels, dark }: { labels: Record<DayState, string>; dark?: boolean }) {
  return (
    <ul className={cn("flex flex-wrap gap-x-5 gap-y-2 text-sm", dark ? "text-white/80" : "text-ink-2")}>
      {(["available", "booked", "tentative", "blocked"] as DayState[]).map((k) => (
        <li key={k} className="flex items-center gap-2"><span className={cn("inline-block size-4 border border-sand", STYLE[k])} aria-hidden />{labels[k]}</li>
      ))}
    </ul>
  );
}

export function MonthNav({ prev, next, prevLabel, nextLabel }: { prev?: string; next?: string; prevLabel: string; nextLabel: string }) {
  return (
    <div className="flex gap-2">
      {prev ? <Link href={prev} className="rounded-full border border-navy px-4 py-1.5 text-sm font-semibold text-navy hover:bg-navy hover:text-white">← {prevLabel}</Link> : null}
      {next ? <Link href={next} className="rounded-full border border-navy px-4 py-1.5 text-sm font-semibold text-navy hover:bg-navy hover:text-white">{nextLabel} →</Link> : null}
    </div>
  );
}
