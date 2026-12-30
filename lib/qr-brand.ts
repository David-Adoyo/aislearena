import QRCode from "qrcode";
import { LOGO_STROKE, MONOGRAM } from "@/components/logo-paths";
import { DEFAULT_TICKET_BG, contrast, normaliseHex } from "@/lib/ticket-theme";

/**
 * Branded ticket QR codes: the event's colour, and a centre badge with the organiser's logo, a short
 * text, or (by default) the Aisle & Arena monogram. Safe for gate scanning by construction:
 *  - highest error correction (H: up to 30% of the code can be covered or damaged);
 *  - the badge covers about 4% of the code's area, well inside that margin;
 *  - squares are always dark on a white background, with a white border (scanners need both);
 *  - the three corner "finder" squares and the code's structure are unchanged.
 * Pure (no Node APIs), so the organiser's live preview can use it in the browser. On the server,
 * lib/server/ticket-qr.ts also decodes every code before it is shown and falls back to a plain one.
 */

export const QR_ECL = "H" as const;
export const MAX_QR_TEXT = 6;
const QUIET = 3; // white border, in modules
const NAVY = "#0e1a3b";

export type QrBrand = { bg?: string | null; accent?: string | null; logo?: string | null; text?: string | null };

/** Uppercase letters, digits, "&", "-" and spaces, at most MAX_QR_TEXT characters. */
export function cleanQrText(v: string | null | undefined): string {
  return (v ?? "").toUpperCase().replace(/[^A-Z0-9&\- ]/g, "").replace(/\s+/g, " ").trim().slice(0, MAX_QR_TEXT);
}

function mix(hex: string, toward: string, t: number) {
  const a = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const b = [1, 3, 5].map((i) => parseInt(toward.slice(i, i + 2), 16));
  return "#" + a.map((x, i) => Math.round(x + (b[i]! - x) * t).toString(16).padStart(2, "0")).join("");
}

/**
 * The colour of the squares: the event's background colour if it is dark enough on white
 * (4.5:1), else its accent, else the background colour darkened step by step, else navy.
 */
export function qrInk(bg?: string | null, accent?: string | null): string {
  const b = normaliseHex(bg) ?? DEFAULT_TICKET_BG;
  const a = normaliseHex(accent);
  if (contrast(b, "#ffffff") >= 4.5) return b;
  if (a && contrast(a, "#ffffff") >= 4.5) return a;
  for (let t = 0.1; t <= 0.9; t += 0.1) { const d = mix(b, "#000000", t); if (contrast(d, "#ffffff") >= 4.5) return d; }
  return NAVY;
}

type Matrix = { size: number; dark: (x: number, y: number) => boolean; badge: { from: number; to: number } | null };

/** The QR module matrix, with the centre cleared for the badge when `withBadge`. */
export function qrMatrix(token: string, withBadge: boolean): Matrix {
  const q = QRCode.create(token, { errorCorrectionLevel: QR_ECL });
  const size = q.modules.size;
  // An odd badge width centred on the code: about 21% of the width (with a one-module white rim).
  let w = Math.round(size * 0.21); if (w % 2 === 0) w += 1;
  const from = (size - w) / 2, to = from + w - 1;
  const badge = withBadge ? { from: from - 1, to: to + 1 } : null;
  const inBadge = (x: number, y: number) => !!badge && x >= badge.from && x <= badge.to && y >= badge.from && y <= badge.to;
  return { size, dark: (x, y) => !inBadge(x, y) && q.modules.get(y, x) === 1, badge };
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

/** SVG markup for a ticket code. `plain` draws the standard black-and-white code with no badge. */
export function qrSvg(token: string, brand: QrBrand = {}, opts: { plain?: boolean; label?: string } = {}): string {
  const plain = !!opts.plain;
  const m = qrMatrix(token, !plain);
  const ink = plain ? "#000000" : qrInk(brand.bg, brand.accent);
  const n = m.size, full = n + QUIET * 2;
  const isFinder = (x: number, y: number) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
  let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (m.dark(x, y) && (plain || !isFinder(x, y))) d += `M${x + QUIET} ${y + QUIET}h1v1h-1z`;
  const parts = [`<rect width="${full}" height="${full}" fill="#ffffff"/>`, `<path d="${d}" fill="${ink}" shape-rendering="crispEdges"/>`];
  if (!plain) {
    // Corner finder squares, slightly rounded (same geometry as the standard 7x7 / 5x5 / 3x3 pattern).
    for (const [fx, fy] of [[0, 0], [n - 7, 0], [0, n - 7]] as const) {
      const X = fx + QUIET, Y = fy + QUIET;
      parts.push(`<path fill-rule="evenodd" fill="${ink}" d="M${X + 1.6} ${Y}h3.8a1.6 1.6 0 0 1 1.6 1.6v3.8a1.6 1.6 0 0 1-1.6 1.6h-3.8a1.6 1.6 0 0 1-1.6-1.6v-3.8a1.6 1.6 0 0 1 1.6-1.6zM${X + 1.8} ${Y + 1}h3.4a.8 .8 0 0 1 .8 .8v3.4a.8 .8 0 0 1-.8 .8h-3.4a.8 .8 0 0 1-.8-.8v-3.4a.8 .8 0 0 1 .8-.8z"/>`);
      parts.push(`<rect x="${X + 2}" y="${Y + 2}" width="3" height="3" rx=".7" fill="${ink}"/>`);
    }
    const b = m.badge!;
    const bx = b.from + QUIET + 0.5, bw = b.to - b.from; // inside the white rim
    parts.push(`<rect x="${bx}" y="${bx}" width="${bw}" height="${bw}" rx="${bw * 0.22}" fill="#ffffff" stroke="${ink}" stroke-width=".35"/>`);
    const pad = bw * 0.12, ix = bx + pad, iw = bw - pad * 2;
    const text = cleanQrText(brand.text);
    if (brand.logo) {
      parts.push(`<image href="${esc(brand.logo)}" x="${ix}" y="${ix}" width="${iw}" height="${iw}" preserveAspectRatio="xMidYMid meet"/>`);
    } else if (text) {
      const fs = Math.min(iw * 0.62, (iw * 1.75) / Math.max(text.length, 1));
      parts.push(`<text x="${bx + bw / 2}" y="${bx + bw / 2}" fill="${ink}" font-family="Bricolage Grotesque, Inter, Arial, sans-serif" font-weight="800" font-size="${fs.toFixed(2)}" text-anchor="middle" dominant-baseline="central" letter-spacing="-0.02em">${esc(text)}</text>`);
    } else {
      // Default: the Aisle & Arena monogram, white on navy.
      const [vx, vy, vw, vh] = MONOGRAM.viewBox.split(" ").map(Number) as [number, number, number, number];
      const s = (iw * 0.86) / Math.max(vw, vh);
      parts.push(`<rect x="${ix}" y="${ix}" width="${iw}" height="${iw}" rx="${iw * 0.2}" fill="${NAVY}"/>`);
      parts.push(`<g transform="translate(${ix + iw / 2 - (vx + vw / 2) * s} ${ix + iw / 2 - (vy + vh / 2) * s}) scale(${s})"><path d="${MONOGRAM.d}" fill="#ffffff" stroke="#ffffff" stroke-width="${LOGO_STROKE * 1.4}" stroke-linejoin="round"/></g>`);
    }
  }
  const label = opts.label ? ` role="img" aria-label="${esc(opts.label)}"` : ` aria-hidden="true"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${full} ${full}"${label}>${parts.join("")}</svg>`;
}
