import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self)" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://tile.openstreetmap.org",
      "font-src 'self'",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  images: { formats: ["image/avif", "image/webp"] },
  // Photo uploads go through server actions (5 MB per photo plus form overhead).
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  async headers() {
    const scanner = [{ key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=()" }];
    const noStore = [{ key: "Cache-Control", value: "private, no-store" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }];
    const privatePaths = ["account", "business", "organiser", "admin", "pay", "sign-in", "scan"].flatMap((a) => [`/${a}`, `/${a}/:path*`, `/:lang/${a}`, `/:lang/${a}/:path*`]);
    return [
      { source: "/:path*", headers: securityHeaders },
      ...["/scan", "/scan/:path*", "/:lang/scan", "/:lang/scan/:path*"].map((source) => ({ source, headers: scanner })),
      ...privatePaths.map((source) => ({ source, headers: noStore })),
    ];
  },
};

export default nextConfig;
