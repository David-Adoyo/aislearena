import type { Metadata } from "next";
import { dbConfigured } from "@/lib/server/db";
import { PlatformUnavailable } from "@/components/app/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Platform admin", robots: { index: false, follow: false } };

export default function Layout({ children }: LayoutProps<"/[lang]/admin">) {
  if (!dbConfigured) return <PlatformUnavailable />;
  return children;
}
