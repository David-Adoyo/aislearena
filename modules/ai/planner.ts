/**
 * Planning assistant (masterplan D7, Stage 11). Grounded: it only recommends listings it
 * is given (from platform search), cites every one it uses, never invents prices,
 * availability, ratings or verification, and labels budget splits as indicative.
 * Runs as deterministic rules; an LLM ({{AI_PROVIDER}}) can later phrase the answer,
 * but the facts come from this function's tool results.
 */

export type PlannerInput = { occasion: string; city?: string; guests?: number; budget?: number; currency: string; text?: string };
export type CandidateListing = {
  id: string; name: string; category: string; city: string; serviceAreas: string[];
  fromPrice?: number | null; currency: string; capacity?: number | null; verified: boolean; href: string;
};

/** General guidance splits (share of total budget, %) — not derived from platform quotations. */
const splits: Record<string, Record<string, number>> = {
  wedding: { "Venue": 30, "Catering": 28, "Photo & video": 10, "Décor & flowers": 10, "Music & MC": 6, "Attire & beauty": 8, "Planner": 5, "Contingency": 3 },
  birthday: { "Venue": 30, "Food & cake": 35, "Entertainment": 15, "Décor": 12, "Contingency": 8 },
  corporate: { "Venue & AV": 40, "Catering": 30, "Production & staging": 15, "Photography": 5, "Contingency": 10 },
  conference: { "Venue & AV": 40, "Catering": 25, "Production & staging": 15, "Marketing & ticketing": 10, "Contingency": 10 },
};

const categoriesFor: Record<string, string[]> = {
  wedding: ["wedding-venues", "wedding-caterers", "caterers", "wedding-photographers", "videographers", "decorators", "florists", "djs", "mcs", "wedding-planners", "makeup-artists"],
  birthday: ["party-venues", "caterers", "cake-designers", "djs", "decorators", "photo-booths"],
  corporate: ["conference-venues", "corporate-event-planners", "caterers", "sound-and-lighting", "event-photographers"],
  conference: ["conference-venues", "corporate-event-planners", "caterers", "sound-and-lighting", "event-photographers"],
};

/** Very small parser for free text like "wedding in Nairobi, 250 guests, KSh 2.5 million". */
export function parsePrompt(text: string, cities: { slug: string; name: string }[]): Partial<PlannerInput> {
  const t = text.toLowerCase();
  const occasion = ["wedding", "birthday", "conference", "corporate"].find((o) => t.includes(o)) ?? (t.includes("party") ? "birthday" : undefined);
  const city = cities.find((c) => t.includes(c.name.toLowerCase()))?.slug;
  const guests = Number(t.match(/(\d[\d,]*)\s*(?:guests|people|pax|attendees)/)?.[1]?.replace(/,/g, "")) || undefined;
  const money = t.match(/(?:ksh|kes|\$|usd|£|gbp|€|eur|ngn|₦|r|zar)?\s*([\d.,]+)\s*(million|m|k|thousand)?/g);
  let budgetMajor: number | undefined;
  for (const m of money ?? []) {
    const mm = m.match(/([\d.,]+)\s*(million|m|k|thousand)?/);
    if (!mm) continue;
    const n = Number(mm[1]!.replace(/,/g, ""));
    const mult = mm[2] === "million" || mm[2] === "m" ? 1e6 : mm[2] === "k" || mm[2] === "thousand" ? 1e3 : 1;
    const v = n * mult;
    if (v >= 1000 && (!guests || v !== guests)) budgetMajor = Math.max(budgetMajor ?? 0, v);
  }
  return { occasion, city, guests, budget: budgetMajor !== undefined ? Math.round(budgetMajor * 100) : undefined };
}

export function plan(input: PlannerInput, listings: CandidateListing[]) {
  const occ = splits[input.occasion] ? input.occasion : "wedding";
  const budgetSplit = Object.entries(splits[occ]!).map(([label, pct]) => ({
    label, pct, amount: input.budget ? Math.round((input.budget * pct) / 100) : null,
  }));
  const wanted = categoriesFor[occ] ?? [];
  const perCategoryBudget = (cat: string) => {
    if (!input.budget) return null;
    const share = cat.includes("venue") ? 30 : cat.includes("cater") ? 28 : 10;
    return Math.round((input.budget * share) / 100);
  };
  const matches = listings
    .filter((l) => wanted.includes(l.category))
    // A named city is a hard requirement: never suggest someone who doesn't serve it.
    .filter((l) => !input.city || l.city === input.city || l.serviceAreas.includes(input.city))
    .map((l) => {
      const reasons: string[] = [];
      let score = 0;
      if (input.city && (l.city === input.city || l.serviceAreas.includes(input.city))) { score += 3; reasons.push("Serves your city"); }
      const cap = perCategoryBudget(l.category);
      if (cap && l.fromPrice != null && l.currency === input.currency && l.fromPrice <= cap) { score += 2; reasons.push("Starting price fits the indicative budget"); }
      if (input.guests && l.capacity && l.capacity >= input.guests) { score += 2; reasons.push(`Holds ${l.capacity}+ guests`); }
      if (l.verified) { score += 1; reasons.push("Verified"); }
      return { listing: l, score, reasons };
    })
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
  return {
    occasion: occ,
    budgetSplit,
    budgetNote: "Indicative general guidance — not based on platform quotations yet. Real quotes will vary.",
    matches,
    sources: matches.map((m) => m.listing.id),
    disclaimer: "Availability, final prices and verification are confirmed only by each professional's quotation.",
  };
}
