"use client";

import { useEffect, useId, useState } from "react";
import { Search } from "lucide-react";
import { useCountry } from "@/lib/market-client";
import { cn } from "@/lib/cn";

type Opt = { value: string; label: string };
type CityOpt = Opt & { country: string; group: string };

type Props = {
  actions: { plan: string; hire: string; events: string };
  occasions: Opt[];
  categories: Opt[];
  eventTypes: Opt[];
  cities: CityOpt[];
  labels: {
    tabPlan: string; tabHire: string; tabEvents: string; what: string; where: string; when: string; guests: string;
    service: string; kind: string; search: string; anywhere: string;
  };
};

const fieldWrap = "flex min-w-0 flex-1 flex-col justify-center px-4 py-2.5 sm:px-5";
const labelCls = "truncate whitespace-nowrap text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-ink-3";
const controlCls = "mt-0.5 w-full min-w-0 truncate bg-transparent text-[0.95rem] font-medium text-charcoal outline-none";

export function HeroSearch({ actions, occasions, categories, eventTypes, cities, labels }: Props) {
  const [tab, setTab] = useState<"plan" | "hire" | "events">("plan");
  const country = useCountry();
  const [city, setCity] = useState("");
  const id = useId();

  useEffect(() => {
    if (!city && country) {
      const first = cities.find((c) => c.country === country);
      if (first) setCity(first.value);
    }
  }, [country, cities, city]);

  const tabs = [
    { key: "plan" as const, label: labels.tabPlan },
    { key: "hire" as const, label: labels.tabHire },
    { key: "events" as const, label: labels.tabEvents },
  ];
  const groups = [...new Set(cities.map((c) => c.group))];
  const citySelect = (
    <div className={fieldWrap}>
      <label htmlFor={`${id}-city`} className={labelCls}>{labels.where}</label>
      <select id={`${id}-city`} name="city" value={city} onChange={(e) => setCity(e.target.value)} className={controlCls}>
        <option value="">{labels.anywhere}</option>
        {groups.map((g) => (
          <optgroup key={g} label={g}>
            {cities.filter((c) => c.group === g).map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
  const dateField = (
    <div className={cn(fieldWrap, "sm:max-w-[10rem]")}>
      <label htmlFor={`${id}-date`} className={labelCls}>{labels.when}</label>
      <input id={`${id}-date`} name="date" type="date" className={controlCls} />
    </div>
  );

  return (
    <div className="w-full">
      <div role="tablist" aria-label={labels.search} className="mb-3 inline-flex rounded-xl bg-champagne p-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            type="button"
            id={`${id}-tab-${t.key}`}
            aria-selected={tab === t.key}
            aria-controls={`${id}-panel`}
            onClick={() => setTab(t.key)}
            className={cn("rounded-xl px-4 py-2 text-sm font-semibold transition-colors", tab === t.key ? "bg-charcoal text-ivory" : "text-ink-2 hover:text-charcoal")}
          >
            {t.label}
          </button>
        ))}
      </div>
      <form
        id={`${id}-panel`}
        role="tabpanel"
        aria-labelledby={`${id}-tab-${tab}`}
        action={actions[tab]}
        method="get"
        className="flex flex-col divide-y divide-sand overflow-hidden rounded-[var(--radius-xl)] border border-sand bg-white shadow-[0_18px_50px_-24px_rgba(31,28,25,0.35)] sm:flex-row sm:items-stretch sm:divide-x sm:divide-y-0 sm:rounded-xl rtl:sm:divide-x-reverse"
      >
        {tab === "plan" && (
          <>
            <div className={cn(fieldWrap, "sm:flex-[1.3]")}>
              <label htmlFor={`${id}-occ`} className={labelCls}>{labels.what}</label>
              <select id={`${id}-occ`} name="occasion" className={controlCls} defaultValue={occasions[0]?.value}>
                {occasions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            {citySelect}
            {dateField}
            <div className={cn(fieldWrap, "sm:max-w-[6.5rem]")}>
              <label htmlFor={`${id}-g`} className={labelCls}>{labels.guests}</label>
              <input id={`${id}-g`} name="guests" type="number" min={1} inputMode="numeric" placeholder="120" className={controlCls} />
            </div>
          </>
        )}
        {tab === "hire" && (
          <>
            <input type="hidden" name="type" value="services" />
            <div className={fieldWrap}>
              <label htmlFor={`${id}-cat`} className={labelCls}>{labels.service}</label>
              <select id={`${id}-cat`} name="category" className={controlCls} defaultValue="">
                <option value="">—</option>
                {categories.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            {citySelect}
            {dateField}
          </>
        )}
        {tab === "events" && (
          <>
            <input type="hidden" name="type" value="events" />
            {citySelect}
            {dateField}
            <div className={fieldWrap}>
              <label htmlFor={`${id}-kind`} className={labelCls}>{labels.kind}</label>
              <select id={`${id}-kind`} name="kind" className={controlCls} defaultValue="">
                <option value="">—</option>
                {eventTypes.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </>
        )}
        <div className="p-2">
          <button type="submit" className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-charcoal px-6 font-extrabold uppercase text-ivory transition-colors hover:bg-apricot hover:text-navy sm:h-full sm:min-h-12 sm:w-auto">
            <Search className="h-4 w-4" aria-hidden />
            {labels.search}
          </button>
        </div>
      </form>
    </div>
  );
}
