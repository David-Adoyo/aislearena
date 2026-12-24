/**
 * Ticket branding: organisers pick a background and an accent colour (free for every
 * organiser). Whatever they pick, the ticket stays readable: text colour is chosen for
 * contrast automatically, an accent that is too faint on the background is only used for
 * the decorative stripe, and the QR code always sits on white so gates can scan it.
 */
export const DEFAULT_TICKET_BG = "#0e1a3b";
export const DEFAULT_TICKET_ACCENT = "#f6b72f";
export const MAX_TICKET_MESSAGE = 140;

/** Ready-made combinations offered in the organiser's design tab. */
export const TICKET_PRESETS: { name: string; bg: string; accent: string }[] = [
  { name: "Midnight & saffron", bg: "#0e1a3b", accent: "#f6b72f" },
  { name: "Black & gold", bg: "#111111", accent: "#d4af37" },
  { name: "Forest & lime", bg: "#0f3d2e", accent: "#b7e36a" },
  { name: "Ocean & coral", bg: "#0b3b5c", accent: "#ff8a65" },
  { name: "Ivory & ink", bg: "#fbf7ee", accent: "#0e1a3b" },
  { name: "Sunset & plum", bg: "#f6b72f", accent: "#3b1250" },
];

export function normaliseHex(v: string | null | undefined): string | null {
  const s = (v ?? "").trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(s)) return s;
  if (/^#[0-9a-f]{3}$/.test(s)) return "#" + s.slice(1).split("").map((c) => c + c).join("");
  return null;
}

function luminance(hex: string) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
}

export function contrast(a: string, b: string) {
  const la = luminance(a), lb = luminance(b);
  const x = Math.max(la, lb), y = Math.min(la, lb);
  return (x + 0.05) / (y + 0.05);
}

export type TicketTheme = { bg: string; accent: string; fg: string; muted: string; label: string; dark: boolean };

/** Resolve stored colours (null = platform default) into a readable palette. */
export function ticketTheme(bg?: string | null, accent?: string | null): TicketTheme {
  const b = normaliseHex(bg) ?? DEFAULT_TICKET_BG;
  const a = normaliseHex(accent) ?? DEFAULT_TICKET_ACCENT;
  const dark = contrast(b, "#ffffff") >= contrast(b, "#0e1a3b");
  // Navy reads well on light colours; on mid-tones where neither white nor navy reaches
  // 4.5:1, pure black does.
  const fg = dark ? (contrast(b, "#ffffff") >= 4.5 || contrast(b, "#000000") < 4.5 ? "#ffffff" : "#000000") : contrast(b, "#0e1a3b") >= 4.5 ? "#0e1a3b" : "#000000";
  return {
    bg: b, accent: a, fg, dark,
    muted: fg === "#ffffff" ? "rgba(255,255,255,0.86)" : fg === "#000000" ? "#000000" : "rgba(14,26,59,0.82)",
    // Small text in the accent colour only when it is readable (WCAG AA, 4.5:1).
    label: contrast(a, b) >= 4.5 ? a : fg,
  };
}
