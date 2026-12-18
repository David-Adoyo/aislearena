import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { slotPhotos } from "@/config/photos";

describe("photo registry", () => {
  it("never assigns one photo to two slots", () => {
    const seen = new Map<string, string>();
    for (const [slot, photo] of Object.entries(slotPhotos)) {
      expect(seen.get(photo.src), `${photo.src} is used by ${seen.get(photo.src)} and ${slot}`).toBeUndefined();
      seen.set(photo.src, slot);
    }
  });
  it("points at files that exist and describes each one", () => {
    for (const photo of Object.values(slotPhotos)) {
      expect(existsSync(join(process.cwd(), "public", photo.src)), photo.src).toBe(true);
      expect(photo.alt.length).toBeGreaterThan(10);
    }
  });
});
