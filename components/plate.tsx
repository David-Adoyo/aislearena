import type { Motif } from "@/config/categories";
import type { Tone } from "@/content/types";
import { Camera } from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/cn";

/**
 * Image frame. Shows a photograph when one is given. Without one it shows a plain
 * brand panel — a soft glow and a small camera mark — never illustration: the site
 * uses real-looking photography only (config/photos.ts). `motif` and `seed` are kept
 * for callers but no longer drawn.
 */
const panels: Record<Tone, string> = {
  charcoal: "bg-navy text-apricot/50",
  ink: "bg-navy-2 text-apricot/50",
  olive: "bg-navy-2 text-apricot/50",
  terracotta: "bg-apricot text-navy/35",
  gold: "bg-apricot text-navy/35",
  champagne: "bg-[#fff8e6] text-navy/30",
};

export function Plate({
  tone = "charcoal",
  className,
  label,
  photo,
  sizes = "(min-width: 1024px) 33vw, 100vw",
  priority,
}: {
  /** Photo path under /public; when set the plate shows the photograph instead of the motif. */
  photo?: string;
  sizes?: string;
  priority?: boolean;
  motif?: Motif;
  tone?: Tone;
  seed?: string;
  className?: string;
  /** Accessible description; omit for decorative use. */
  label?: string;
}) {
  // Callers often pass "absolute inset-0"; keep "relative" only when they don't position it themselves.
  const pos = /\b(absolute|fixed|sticky)\b/.test(className ?? "") ? "" : "relative";
  if (photo)
    return (
      <div className={cn(pos, "overflow-hidden bg-navy", className)}>
        <Image src={photo} alt={label ?? ""} fill sizes={sizes} priority={priority} className="object-cover object-[50%_30%]" />
      </div>
    );
  return (
    <div className={cn(pos, "grid place-items-center overflow-hidden bg-[radial-gradient(60%_60%_at_50%_40%,rgba(246,183,47,0.18),transparent_75%)]", panels[tone], className)} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <Camera className="h-[18%] max-h-10 min-h-4 w-auto" strokeWidth={1.25} aria-hidden />
    </div>
  );
}
