import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { AMP } from "@/components/amp-path";

export const ogSize = { width: 1200, height: 630 };

async function fonts() {
  const dir = join(process.cwd(), "assets/og");
  const [display, sans] = await Promise.all([readFile(join(dir, "fraunces-latin-500-normal.woff")), readFile(join(dir, "manrope-latin-600-normal.woff"))]);
  return [
    { name: "Fraunces", data: display, weight: 500 as const, style: "normal" as const },
    { name: "Manrope", data: sans, weight: 600 as const, style: "normal" as const },
  ];
}

/** Branded 1200×630 card. Text is Latin-only by design (fonts are Latin subsets). */
export async function ogCard({ eyebrow, title, meta }: { eyebrow: string; title: string; meta?: string }) {
  const size = title.length > 60 ? 58 : title.length > 36 ? 68 : 80;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#1F1C19", color: "#FAF7F2", padding: "64px 72px", fontFamily: "Manrope" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <svg width={52} height={49} viewBox={`0 0 ${AMP.w} ${AMP.h}`}><path d={AMP.d} fill="#B08D57" /></svg>
          <div style={{ fontFamily: "Fraunces", fontSize: 34 }}>Aisle &amp; Arena</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ fontSize: 22, letterSpacing: 4, textTransform: "uppercase", color: "#B08D57" }}>{eyebrow}</div>
          <div style={{ fontFamily: "Fraunces", fontSize: size, lineHeight: 1.05, maxWidth: 1000 }}>{title}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, color: "#D9CBB4" }}>
          <div>{meta ?? "Plan it. Book it. Live it."}</div>
          <div>aisleandarena.com</div>
        </div>
      </div>
    ),
    { ...ogSize, fonts: await fonts() },
  );
}
