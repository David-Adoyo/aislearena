import type { Metadata, Viewport } from "next";
import { dbConfigured } from "@/lib/server/db";
import { PlatformUnavailable } from "@/components/app/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Gate scanner", robots: { index: false, follow: false }, manifest: "/scan.webmanifest" };
export const viewport: Viewport = { themeColor: "#0E1A3B" };

export default function Layout({ children }: LayoutProps<"/[lang]/scan">) {
  if (!dbConfigured) return <PlatformUnavailable />;
  return children;
}
