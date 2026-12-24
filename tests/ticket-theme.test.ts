import { describe, expect, it } from "vitest";
import { DEFAULT_TICKET_ACCENT, DEFAULT_TICKET_BG, TICKET_PRESETS, contrast, normaliseHex, ticketTheme } from "@/lib/ticket-theme";
import { contentFor, renderEmailHtml } from "@/modules/email/layout";

describe("ticket branding colours", () => {
  it("normalises hex and rejects anything else", () => {
    expect(normaliseHex("#ABC")).toBe("#aabbcc");
    expect(normaliseHex(" #0E1A3B ")).toBe("#0e1a3b");
    expect(normaliseHex("red")).toBeNull();
    expect(normaliseHex("#12345")).toBeNull();
    expect(normaliseHex("url(javascript:1)")).toBeNull();
  });

  it("falls back to the platform default", () => {
    const t = ticketTheme(null, null);
    expect([t.bg, t.accent, t.fg]).toEqual([DEFAULT_TICKET_BG, DEFAULT_TICKET_ACCENT, "#ffffff"]);
    expect(t.label).toBe(DEFAULT_TICKET_ACCENT);
  });

  it("always picks readable text, whatever the organiser chooses", () => {
    for (const bg of ["#ffffff", "#fbf7ee", "#f6b72f", "#777777", "#0e1a3b", "#000000", "#ff00ff", "#00ff00"]) {
      const t = ticketTheme(bg, bg);
      expect(contrast(t.fg, t.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t.label, t.bg)).toBeGreaterThanOrEqual(4.5);
    }
    expect(ticketTheme("#777777", null).fg).toBe("#000000");
  });

  it("uses the accent for small text only when it is readable", () => {
    expect(ticketTheme("#ffffff", "#f6b72f").label).toBe("#0e1a3b"); // saffron on white is too faint
    expect(ticketTheme("#111111", "#d4af37").label).toBe("#d4af37");
  });

  it("every preset has readable text and a visible accent stripe", () => {
    for (const p of TICKET_PRESETS) {
      const t = ticketTheme(p.bg, p.accent);
      expect(contrast(t.fg, t.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(p.accent, p.bg)).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("ticket email", () => {
  it("shows the event card in the organiser's colours, escaped", () => {
    const html = renderEmailHtml(contentFor("tickets_issued.email", {
      name: "Amina", event: "Sunset <Sessions>", reference: "AA-1", url: "https://aislearena.co.ke/account/tickets",
      when: "Saturday 13 February 2027 at 19:00", venue: "Karura", brand_bg: "#111111", brand_accent: "#d4af37", brand_message: "Dress code: all white", brand_logo: "https://aislearena.co.ke/media/x",
    }, "Your tickets", "text"));
    expect(html).toContain("background:#111111");
    expect(html).toContain("background:#d4af37");
    expect(html).toContain("Sunset &lt;Sessions&gt;");
    expect(html).toContain("Dress code: all white");
    expect(html).toContain('src="https://aislearena.co.ke/media/x"');
  });

  it("falls back to the default colours and ignores bad values", () => {
    const html = renderEmailHtml(contentFor("tickets_issued.email", { name: "A", event: "E", reference: "R", when: "Today", venue: "V", brand_bg: "red;background:url(x)", brand_accent: null }, "S", "t"));
    expect(html).toContain(`background:${DEFAULT_TICKET_BG}`);
    expect(html).not.toContain("url(x)");
  });
});
