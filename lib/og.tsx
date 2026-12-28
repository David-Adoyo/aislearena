import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { LOGO_STROKE, WORDMARK } from "@/components/logo-paths";

export const ogSize = { width: 1200, height: 630 };

async function fonts() {
  const dir = join(process.cwd(), "assets/og");
  const [display, sans] = await Promise.all([readFile(join(dir, "bricolage-grotesque-latin-800-normal.woff")), readFile(join(dir, "inter-latin-500-normal.woff"))]);
  return [
    { name: "Bricolage", data: display, weight: 800 as const, style: "normal" as const },
    { name: "Inter", data: sans, weight: 500 as const, style: "normal" as const },
  ];
}

/** Branded 1200×630 card. Text is Latin-only by design (fonts are Latin subsets). */
export async function ogCard({ eyebrow, title, meta }: { eyebrow: string; title: string; meta?: string }) {
  const size = title.length > 60 ? 58 : title.length > 36 ? 68 : 80;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#070D22", color: "#FFFFFF", padding: "64px 72px", fontFamily: "Inter", fontWeight: 500 }}>
        <div style={{ display: "flex", alignSelf: "flex-start", alignItems: "center", background: "#0e1a3b", borderRadius: 999, padding: "14px 30px" }}>
          <svg width={340} height={50} viewBox={WORDMARK.viewBox}><path d={WORDMARK.d} fill="#F6B72F" stroke="#F6B72F" strokeWidth={LOGO_STROKE} strokeLinejoin="round" /></svg>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ fontSize: 22, color: "#f6b72f" }}>{eyebrow}</div>
          <div style={{ fontFamily: "Bricolage", fontSize: size, fontWeight: 800, lineHeight: 1.04, letterSpacing: -1.5, maxWidth: 1040 }}>{title}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, color: "#FFE4BF" }}>
          <div>{meta ?? "Plan it. Book it. Live it."}</div>
          <div>aislearena.co.ke</div>
        </div>
      </div>
    ),
    { ...ogSize, fonts: await fonts() },
  );
}
