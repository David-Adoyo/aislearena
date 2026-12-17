import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { AMP } from "@/components/amp-path";

export const ogSize = { width: 1200, height: 630 };

async function fonts() {
  const dir = join(process.cwd(), "assets/og");
  const [display, sans] = await Promise.all([readFile(join(dir, "rubik-latin-800-normal.woff")), readFile(join(dir, "rubik-latin-500-normal.woff"))]);
  return [
    { name: "Rubik", data: display, weight: 800 as const, style: "normal" as const },
    { name: "Rubik", data: sans, weight: 500 as const, style: "normal" as const },
  ];
}

/** Branded 1200×630 card. Text is Latin-only by design (fonts are Latin subsets). */
export async function ogCard({ eyebrow, title, meta }: { eyebrow: string; title: string; meta?: string }) {
  const size = title.length > 60 ? 58 : title.length > 36 ? 68 : 80;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0E1A3B", color: "#FAF7F2", padding: "64px 72px", fontFamily: "Rubik", fontWeight: 500 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <svg width={52} height={49} viewBox={`0 0 ${AMP.w} ${AMP.h}`}><path d={AMP.d} fill="#FECD8C" /></svg>
          <div style={{ fontSize: 30, fontWeight: 800, textTransform: "uppercase" }}>Aisle &amp; Arena</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ fontSize: 22, letterSpacing: 4, textTransform: "uppercase", color: "#FECD8C" }}>{eyebrow}</div>
          <div style={{ fontSize: size, fontWeight: 800, lineHeight: 1.02, maxWidth: 1040, textTransform: "uppercase" }}>{title}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, color: "#FFE4BF" }}>
          <div>{meta ?? "Plan it. Book it. Live it."}</div>
          <div>aisleandarena.com</div>
        </div>
      </div>
    ),
    { ...ogSize, fonts: await fonts() },
  );
}
