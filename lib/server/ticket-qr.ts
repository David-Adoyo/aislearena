import jsQR from "jsqr";
import { qrMatrix, qrSvg, type QrBrand } from "@/lib/qr-brand";

/**
 * The ticket QR as shown to buyers. Every branded code is decoded here before it is shown, with
 * the centre badge treated both as blank and as solid dark (the two extremes any logo or text can
 * produce); if either fails to give back the exact ticket code, the plain black-and-white code is
 * shown instead, so branding can never cost a scan at the gate.
 */

const cache = new Map<string, boolean>();

function decodes(token: string, badgeDark: boolean): boolean {
  const m = qrMatrix(token, true);
  const quiet = 4, scale = 4, n = m.size, w = (n + quiet * 2) * scale;
  const px = new Uint8ClampedArray(w * w * 4).fill(255);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const inBadge = !!m.badge && x >= m.badge.from && x <= m.badge.to && y >= m.badge.from && y <= m.badge.to;
    if (!(m.dark(x, y) || (inBadge && badgeDark))) continue;
    for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) {
      const i = (((y + quiet) * scale + dy) * w + (x + quiet) * scale + dx) * 4;
      px[i] = px[i + 1] = px[i + 2] = 0;
    }
  }
  return jsQR(px, w, w, { inversionAttempts: "dontInvert" })?.data === token;
}

export function brandedQrIsSafe(token: string): boolean {
  const hit = cache.get(token);
  if (hit !== undefined) return hit;
  const ok = decodes(token, false) && decodes(token, true);
  if (cache.size > 2000) cache.clear();
  cache.set(token, ok);
  return ok;
}

export function ticketQrSvg(token: string, brand: QrBrand, label: string): string {
  return brandedQrIsSafe(token) ? qrSvg(token, brand, { label }) : qrSvg(token, {}, { plain: true, label });
}
