import { describe, expect, it } from "vitest";
import jsQR from "jsqr";
import sharp from "sharp";
import { cleanQrText, qrInk, qrSvg } from "@/lib/qr-brand";
import { brandedQrIsSafe, ticketQrSvg } from "@/lib/server/ticket-qr";
import { contrast } from "@/lib/ticket-theme";
import { generateSigningKey, issueCredential, issueCredentialAA1 } from "@/modules/ticketing/credentials";

const key = generateSigningKey("kqr");
const token = (i: number) => issueCredential(key, crypto.randomUUID(), crypto.randomUUID(), 1 + (i % 3));

// Draw the real SVG (rounded corners, badge, colours) as an image, then read it like a scanner would.
async function scan(svg: string, px = 360) {
  const { data, info } = await sharp(Buffer.from(svg)).resize(px, px).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data ?? null;
}

const LOGO = "data:image/svg+xml;base64," + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#111"/><circle cx="5" cy="5" r="3" fill="#e33"/></svg>').toString("base64");

describe("branded ticket QR codes", () => {
  const brands = [
    { name: "default monogram", brand: {} },
    { name: "navy event, text", brand: { bg: "#0e1a3b", accent: "#f6b72f", text: "SAUTI" } },
    { name: "light (saffron) event falls back to a dark ink", brand: { bg: "#f6b72f", accent: "#3b1250" } },
    { name: "pale event with no dark accent is darkened", brand: { bg: "#fbf7ee", accent: "#ffe9b3", text: "KCB" } },
    { name: "logo in the centre", brand: { bg: "#0f3d2e", accent: "#b7e36a", logo: LOGO } },
  ];
  for (const { name, brand } of brands) {
    it(`scans: ${name}`, async () => {
      for (let i = 0; i < 4; i++) {
        const t = token(i);
        expect(await scan(qrSvg(t, brand))).toBe(t);
      }
    });
  }
  it("scans at small phone-screen sizes too", async () => {
    const t = token(7);
    expect(await scan(qrSvg(t, { bg: "#0b3b5c", text: "AA" }), 200)).toBe(t);
  });
  it("old-format (AA1) codes, which are denser, still scan when branded", async () => {
    const t = issueCredentialAA1(key, crypto.randomUUID(), crypto.randomUUID(), 1);
    expect(await scan(qrSvg(t, { text: "EVENT" }))).toBe(t);
  });
  it("the server check passes, so buyers get the branded code", () => {
    for (let i = 0; i < 20; i++) expect(brandedQrIsSafe(token(i))).toBe(true);
    expect(ticketQrSvg(token(1), { text: "HI" }, "Entry QR")).toContain(">HI</text>");
  });
  it("squares are always dark enough on white", () => {
    for (const [bg, accent] of [["#f6b72f", null], ["#ffffff", "#fff6e0"], ["#ff8a65", "#ffd54f"], ["#0e1a3b", null], [null, null]] as const)
      expect(contrast(qrInk(bg, accent), "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(qrInk("#0f3d2e", "#b7e36a")).toBe("#0f3d2e"); // the event's own colour when it already works
  });
  it("centre text is short and safe", () => {
    expect(cleanQrText("  kcb <b>bank</b> ")).toBe("KCB BB");
    expect(cleanQrText('"><script>')).toBe("SCRIPT");
    expect(qrSvg(token(2), { text: "<x>" })).not.toContain("<x>");
  });
});
