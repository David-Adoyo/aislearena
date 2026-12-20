import { ImageResponse } from "next/og";
import { LOGO_STROKE, MONOGRAM } from "@/components/logo-paths";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0e1a3b" }}>
        <svg width={128} height={88} viewBox={MONOGRAM.viewBox}>
          <path d={MONOGRAM.d} fill="#F6B72F" stroke="#F6B72F" strokeWidth={LOGO_STROKE * 1.4} strokeLinejoin="round" />
        </svg>
      </div>
    ),
    size,
  );
}
