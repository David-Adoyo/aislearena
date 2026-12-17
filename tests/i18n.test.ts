import { describe, expect, it } from "vitest";
import { categories, groups } from "@/config/categories";
import { eventTypes, occasions } from "@/config/occasions";
import { locales } from "@/i18n/config";
import { en } from "@/i18n/dictionaries/en";
import { fr } from "@/i18n/dictionaries/fr";
import { es } from "@/i18n/dictionaries/es";
import { pt } from "@/i18n/dictionaries/pt";
import { ar } from "@/i18n/dictionaries/ar";
import { sw } from "@/i18n/dictionaries/sw";

function keys(o: unknown, prefix = ""): string[] {
  if (typeof o !== "object" || o === null) return [prefix];
  return Object.entries(o).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k));
}

describe("dictionaries", () => {
  const base = keys(en).sort();
  for (const [name, d] of Object.entries({ fr, es, pt, ar, sw })) {
    it(`${name} has every English key, non-empty`, () => {
      expect(keys(d).sort()).toEqual(base);
      for (const k of keys(d)) {
        const v = k.split(".").reduce<unknown>((o, p) => (o as Record<string, unknown>)[p], d);
        expect(typeof v === "string" ? v.trim().length : 1, `${name}.${k}`).toBeGreaterThan(0);
      }
    });
  }
  it("taxonomy names are translated for every locale", () => {
    for (const item of [...categories, ...groups, ...occasions, ...eventTypes])
      for (const l of locales) expect(item.name[l], `${JSON.stringify(item.name.en)}.${l}`).toBeTruthy();
  });
});
