import { ImageResponse } from "next/og";
import { AMP } from "@/components/amp-path";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0E1A3B" }}>
        <svg width={112} height={105} viewBox={`0 0 ${AMP.w} ${AMP.h}`}><path d={AMP.d} fill="#FECD8C" /></svg>
      </div>
    ),
    size,
  );
}
