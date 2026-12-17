import { describe, expect, it } from "vitest";
import { categories } from "@/config/categories";
import { cities, countries, getCountry } from "@/config/markets";
import { eventTypes } from "@/config/occasions";
import { reservedSlugs } from "@/config/reserved-slugs";
import { localePath, locales, stripLocale } from "@/i18n/config";
import { alternates } from "@/lib/seo";
import { isoWithOffset } from "@/lib/dates";

describe("locale paths", () => {
  it("English is unprefixed, others are prefixed", () => {
    expect(localePath("en", "/events")).toBe("/events");
    expect(localePath("fr", "/events")).toBe("/fr/events");
    expect(localePath("ar", "/")).toBe("/ar");
    expect(stripLocale("/sw/plan")).toMatchObject({ locale: "sw", path: "/plan" });
  });
  it("hreflang alternates cover every locale plus x-default", () => {
    const alt = alternates("/plan", "fr");
    expect(alt?.canonical).toMatch(/\/fr\/plan$/);
    expect(Object.keys(alt?.languages ?? {})).toHaveLength(locales.length + 1);
  });
  it("untranslated content canonicalises to English with no alternates", () => {
    const alt = alternates("/guides", "fr", false);
    expect(alt?.canonical).not.toMatch(/\/fr\//);
    expect(alt?.languages).toBeUndefined();
  });
});

describe("slug integrity", () => {
  it("no category collides with a reserved route word or city", () => {
    for (const c of categories) {
      expect(reservedSlugs.has(c.slug), c.slug).toBe(false);
      expect(cities.some((x) => x.slug === c.slug), c.slug).toBe(false);
    }
  });
  it("event-type and city facets never collide", () => {
    for (const t of eventTypes) expect(cities.some((c) => c.slug === t.slug), t.slug).toBe(false);
  });
  it("slugs are unique", () => {
    for (const list of [categories.map((c) => c.slug), cities.map((c) => c.slug), countries.map((c) => c.code)]) expect(new Set(list).size).toBe(list.length);
  });
  it("every city belongs to a known country and timezone", () => {
    for (const c of cities) {
      expect(getCountry(c.country), c.slug).toBeDefined();
      expect(() => new Intl.DateTimeFormat("en", { timeZone: c.timezone })).not.toThrow();
    }
  });
});

describe("dates", () => {
  it("emits local wall-clock time with the venue's UTC offset", () => {
    expect(isoWithOffset("2027-02-13T14:00:00Z", "Africa/Nairobi")).toBe("2027-02-13T17:00:00+03:00");
    expect(isoWithOffset("2027-07-01T12:00:00Z", "Europe/London")).toBe("2027-07-01T13:00:00+01:00");
  });
});
