"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useId, useMemo, useState } from "react";
import { CalendarCheck2, RotateCcw } from "lucide-react";
import { formatMoney, toMinor } from "@/lib/money";
import { useCountry } from "@/lib/market-client";
import { cn } from "@/lib/cn";

type OccasionOpt = {
  slug: string;
  name: string;
  split: { key: string; label: string; pct: number }[];
  checklist: { monthsBefore: number; task: string }[];
  suggested: { slug: string; name: string }[];
};
type CityOpt = { slug: string; name: string; country: string };
type CountryOpt = { code: string; currency: string; formatLocale: string };

type Labels = {
  occasion: string; date: string; guests: string; budget: string; currency: string; city: string; build: string; yourPlan: string;
  budgetSplit: string; checklist: string; monthsBefore: string; weekOf: string; findPros: string; reset: string; perGuest: string;
  guidance: string; saved: string; anywhere: string;
};

type State = { occasion: string; city: string; date: string; guests: string; budget: string; currency: string };
const KEY = "aa_plan_v1";

export function PlanTool({ occasions, cities, countries, currencies, labels, discoverHref, locale }: {
  occasions: OccasionOpt[]; cities: CityOpt[]; countries: CountryOpt[]; currencies: string[]; labels: Labels; discoverHref: string; locale: string;
}) {
  const id = useId();
  const params = useSearchParams();
  const country = useCountry();
  const [s, setS] = useState<State>({ occasion: occasions[0]!.slug, city: "", date: "", guests: "", budget: "", currency: "" });
  const [built, setBuilt] = useState(false);

  useEffect(() => {
    let saved: Partial<State> | null = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) ?? "null"); } catch {}
    const fromUrl: Partial<State> = {};
    for (const k of ["occasion", "city", "date", "guests"] as const) {
      const v = params.get(k);
      if (v) fromUrl[k] = v;
    }
    const hasUrl = Object.keys(fromUrl).length > 0;
    setS((prev) => ({ ...prev, ...(hasUrl ? {} : saved ?? {}), ...fromUrl }));
    if (!hasUrl && saved?.budget) setBuilt(true);
  }, [params]);

  // Default currency follows the city, then the visitor's country.
  useEffect(() => {
    if (s.currency) return;
    const c = cities.find((x) => x.slug === s.city)?.country ?? country;
    const cur = countries.find((x) => x.code === c)?.currency;
    if (cur) setS((p) => ({ ...p, currency: cur }));
  }, [s.city, s.currency, country, cities, countries]);

  const occ = occasions.find((o) => o.slug === s.occasion) ?? occasions[0]!;
  const currency = s.currency || "USD";
  const fmtLocale = `${locale}-${cities.find((c) => c.slug === s.city)?.country ?? country ?? "US"}`;
  const budgetMinor = s.budget ? toMinor(Number(s.budget), currency) : 0;
  const guests = Number(s.guests) || 0;

  const timeline = useMemo(() => {
    const groups = new Map<number, string[]>();
    for (const c of occ.checklist) groups.set(c.monthsBefore, [...(groups.get(c.monthsBefore) ?? []), c.task]);
    const eventDate = s.date ? new Date(s.date + "T12:00:00Z") : null;
    return [...groups.entries()].sort((a, b) => b[0] - a[0]).map(([m, tasks]) => {
      let due: string | null = null;
      if (eventDate) {
        const d = new Date(eventDate);
        d.setUTCMonth(d.getUTCMonth() - m);
        due = new Intl.DateTimeFormat(locale, { month: "short", year: "numeric", timeZone: "UTC" }).format(d);
      }
      return { m, tasks, due, overdue: eventDate ? new Date(eventDate).setUTCMonth(eventDate.getUTCMonth() - m) < Date.now() : false };
    });
  }, [occ, s.date, locale]);

  function build(e: React.FormEvent) {
    e.preventDefault();
    localStorage.setItem(KEY, JSON.stringify(s));
    setBuilt(true);
    requestAnimationFrame(() => document.getElementById(`${id}-plan`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }
  function reset() {
    localStorage.removeItem(KEY);
    setS({ occasion: occasions[0]!.slug, city: "", date: "", guests: "", budget: "", currency: "" });
    setBuilt(false);
  }
  const set = (k: keyof State) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setS((p) => ({ ...p, [k]: e.target.value }));
  const input = "h-12 w-full rounded-[var(--radius-md)] border border-sand bg-white px-3.5 text-[0.95rem] focus:border-charcoal focus:outline-none focus:ring-2 focus:ring-charcoal/10";
  const label = "mb-1.5 block text-sm font-semibold";

  return (
    <div className="grid gap-10 lg:grid-cols-[400px_1fr]">
      <form onSubmit={build} className="h-fit rounded-[var(--radius-xl)] border border-sand bg-white p-6 sm:p-7 lg:sticky lg:top-24">
        <div className="grid gap-4">
          <div>
            <label htmlFor={`${id}-o`} className={label}>{labels.occasion}</label>
            <select id={`${id}-o`} value={s.occasion} onChange={set("occasion")} className={input}>
              {occasions.map((o) => <option key={o.slug} value={o.slug}>{o.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={`${id}-c`} className={label}>{labels.city}</label>
            <select id={`${id}-c`} value={s.city} onChange={(e) => setS((p) => ({ ...p, city: e.target.value, currency: "" }))} className={input}>
              <option value="">{labels.anywhere}</option>
              {cities.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={`${id}-d`} className={label}>{labels.date}</label>
              <input id={`${id}-d`} type="date" value={s.date} onChange={set("date")} className={input} />
            </div>
            <div>
              <label htmlFor={`${id}-g`} className={label}>{labels.guests}</label>
              <input id={`${id}-g`} type="number" min={1} inputMode="numeric" value={s.guests} onChange={set("guests")} className={input} />
            </div>
          </div>
          <div className="grid grid-cols-[1fr_120px] gap-3">
            <div>
              <label htmlFor={`${id}-b`} className={label}>{labels.budget}</label>
              <input id={`${id}-b`} type="number" min={0} step="any" inputMode="decimal" value={s.budget} onChange={set("budget")} className={input} required />
            </div>
            <div>
              <label htmlFor={`${id}-cur`} className={label}>{labels.currency}</label>
              <select id={`${id}-cur`} value={currency} onChange={set("currency")} className={input}>
                {currencies.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <button type="submit" className="mt-2 h-12 rounded-xl bg-charcoal font-extrabold uppercase text-ivory hover:bg-apricot hover:text-navy">{labels.build}</button>
        </div>
      </form>

      <div id={`${id}-plan`} aria-live="polite">
        {built && budgetMinor > 0 ? (
          <div className="space-y-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow">{labels.yourPlan}</p>
                <h2 className="display mt-2 text-4xl">{occ.name}</h2>
                <p className="mt-2 text-ink-2">
                  <span className="tabular font-semibold text-charcoal">{formatMoney({ amount: budgetMinor, currency }, fmtLocale)}</span>
                  {guests > 0 && <> · <span className="tabular">{formatMoney({ amount: Math.round(budgetMinor / guests), currency }, fmtLocale)}</span> {labels.perGuest}</>}
                </p>
              </div>
              <div className="flex items-center gap-3 text-sm text-ink-3">
                <span>{labels.saved}</span>
                <button type="button" onClick={reset} className="inline-flex items-center gap-1.5 rounded-full border border-sand px-3 py-1.5 font-semibold text-charcoal hover:border-charcoal">
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden />{labels.reset}
                </button>
              </div>
            </div>

            <section aria-labelledby={`${id}-split`}>
              <h3 id={`${id}-split`} className="text-lg font-semibold">{labels.budgetSplit}</h3>
              <div className="mt-4 flex h-3 overflow-hidden rounded-full" aria-hidden>
                {occ.split.map((p, i) => (
                  <div key={p.key} style={{ width: `${p.pct}%`, background: ["#1F1C19", "#9C4F33", "#5E6B45", "#B08D57", "#57504A", "#E3D7C3", "#7A5E33", "#6B635B"][i % 8] }} />
                ))}
              </div>
              <table className="mt-5 w-full text-sm">
                <tbody>
                  {occ.split.map((p, i) => (
                    <tr key={p.key} className="border-b border-sand">
                      <td className="py-3">
                        <span className="me-2 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: ["#1F1C19", "#9C4F33", "#5E6B45", "#B08D57", "#57504A", "#E3D7C3", "#7A5E33", "#6B635B"][i % 8] }} />
                        {p.label}
                      </td>
                      <td className="tabular py-3 text-end text-ink-3">{p.pct}%</td>
                      <td className="tabular py-3 text-end font-semibold">{formatMoney({ amount: Math.round((budgetMinor * p.pct) / 100), currency }, fmtLocale)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-3 text-sm text-ink-3">{labels.guidance}</p>
            </section>

            <section aria-labelledby={`${id}-check`}>
              <h3 id={`${id}-check`} className="text-lg font-semibold">{labels.checklist}</h3>
              <ol className="mt-4 space-y-5 border-s border-sand ps-6">
                {timeline.map((g) => (
                  <li key={g.m} className="relative">
                    <span className={cn("absolute -start-[1.95rem] top-1 flex h-4 w-4 items-center justify-center rounded-full border-2 bg-ivory", g.overdue ? "border-terracotta" : "border-charcoal")} aria-hidden />
                    <p className="text-xs font-semibold uppercase tracking-[0.1em] text-gold-text">
                      {g.m === 0 ? labels.weekOf : labels.monthsBefore.replace("{n}", String(g.m))}
                      {g.due && <span className="ms-2 normal-case tracking-normal text-ink-3">· {g.due}</span>}
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {g.tasks.map((t) => (
                        <li key={t} className="flex items-start gap-2 text-[0.95rem]">
                          <CalendarCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" aria-hidden />
                          {t}
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            </section>

            <section>
              <h3 className="text-lg font-semibold">{labels.findPros}</h3>
              <div className="mt-4 flex flex-wrap gap-2">
                {occ.suggested.map((c) => (
                  <Link key={c.slug} href={`${discoverHref}?type=services&category=${c.slug}${s.city ? `&city=${s.city}` : ""}`} className="rounded-full border border-sand bg-white px-4 py-2 text-sm font-medium hover:border-charcoal">
                    {c.name}
                  </Link>
                ))}
              </div>
            </section>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {occasions.slice(0, 4).map((o) => (
              <button key={o.slug} type="button" onClick={() => setS((p) => ({ ...p, occasion: o.slug }))} className={cn("rounded-[var(--radius-lg)] border p-6 text-start transition-colors", s.occasion === o.slug ? "border-charcoal bg-champagne" : "border-sand bg-white hover:border-ink-3")}>
                <p className="display text-2xl">{o.name}</p>
                <p className="mt-2 text-sm text-ink-3">{o.split.slice(0, 3).map((x) => x.label).join(" · ")}</p>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
