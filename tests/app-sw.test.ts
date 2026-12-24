import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { sw, swPatterns } from "@/i18n/app-sw";
import { translator } from "@/lib/app-i18n";

/** Every file whose visible text goes through T(). */
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith(".tsx") ? [p] : [];
  });
}
const files = [
  ...walk("app/[lang]/account"), ...walk("app/[lang]/sign-in"), ...walk("app/[lang]/pay"), "app/[lang]/checkout/[slug]/page.tsx",
  "components/app/booking-view.tsx", "components/app/enquiry-view.tsx", "components/app/db-checkout.tsx", "components/app/ui.tsx", "components/app/nav.ts",
];
const keys = new Set<string>();
for (const f of files) for (const m of readFileSync(f, "utf8").matchAll(/\bT\("((?:[^"\\]|\\.)*)"/g)) keys.add(m[1]!.replace(/\\"/g, '"'));

const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

describe("Kiswahili for the signed-in screens", () => {
  it("finds the phrases", () => expect(keys.size).toBeGreaterThan(300));
  it("has a Kiswahili entry for every phrase", () => expect([...keys].filter((k) => !(k in sw))).toEqual([]));
  it("keeps the same {placeholders}", () => expect(Object.entries(sw).filter(([k, v]) => vars(k) !== vars(v)).map(([k]) => k)).toEqual([]));
  it("translates status values and form messages", () => {
    const T = translator("sw");
    expect(T.status("pending_payment")).toBe("inasubiri malipo");
    expect(T.message("Notification settings saved.")).toBe("Mipangilio ya arifa imehifadhiwa.");
    expect(T.message("Transfer offered to a@b.co. It completes when they sign in and accept; until then your ticket stays valid.")).toContain("a@b.co");
    expect(T("Pay {amount}", { amount: "KSh 100" })).toBe("Lipa KSh 100");
    expect(swPatterns.length).toBeGreaterThan(5);
  });
  it("leaves English unchanged", () => {
    const T = translator("en");
    expect(T("Pay {amount}", { amount: "KSh 100" })).toBe("Pay KSh 100");
    expect(T.message("Notification settings saved.")).toBe("Notification settings saved.");
  });
});
