import { ImageResponse } from "next/og";
import { LOGO_STROKE, MONOGRAM } from "@/components/logo-paths";

/** A square PNG logo for search engines (Organization.logo must be a raster image, 112px or larger). */
export const dynamic = "force-static";

export function GET() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0e1a3b" }}>
        <svg width={360} height={248} viewBox={MONOGRAM.viewBox}>
          <path d={MONOGRAM.d} fill="#F6B72F" stroke="#F6B72F" strokeWidth={LOGO_STROKE * 1.4} strokeLinejoin="round" />
        </svg>
      </div>
    ),
    { width: 512, height: 512 },
  );
}
