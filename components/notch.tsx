import { cn } from "@/lib/cn";

/**
 * Kümmerlein-style corner notch: a square bitten out of the bottom-end corner of a
 * rounded card (which must be `relative overflow-hidden`), with concave joins and a
 * dot in the middle. `bg` must match the surface behind the card.
 */
export function Notch({ size = 88, radius = 30, dot = "h-5 w-5", bg = "bg-white", bgHex = "#ffffff", className }: {
  size?: number; radius?: number; dot?: string; bg?: string; bgHex?: string; className?: string;
}) {
  const corner = { width: radius, height: radius, background: `radial-gradient(circle at 0 0, transparent ${radius - 0.5}px, ${bgHex} ${radius}px)` };
  return (
    <span aria-hidden className={cn("pointer-events-none absolute bottom-0 end-0", className)}>
      <span className={cn("absolute bottom-0 end-0 grid place-items-center rounded-ss-[30px]", bg)} style={{ width: size, height: size, borderStartStartRadius: radius }}>
        <span className={cn("rounded-full bg-apricot", dot)} />
      </span>
      <span className="absolute end-0 rtl:-scale-x-100" style={{ ...corner, bottom: size }} />
      <span className="absolute bottom-0 rtl:-scale-x-100" style={{ ...corner, insetInlineEnd: size }} />
    </span>
  );
}
