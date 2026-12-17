import type { Motif } from "@/config/categories";
import type { Tone } from "@/content/types";
import Image from "next/image";
import { cn } from "@/lib/cn";

/**
 * Art-directed placeholder "plates": abstract editorial compositions in brand tones.
 * The masterplan forbids generic stock people and fake portfolio photography; real,
 * licensed photography replaces these per listing once vendors upload media.
 */
const tones: Record<Tone, { bg: string; a: string; b: string; c: string }> = {
  charcoal: { bg: "#0E1A3B", a: "#FECD8C", b: "#1A2852", c: "#FFF8EE" },
  ink: { bg: "#1A2852", a: "#FECD8C", b: "#2A3A6B", c: "#FFE4BF" },
  terracotta: { bg: "#FECD8C", a: "#0E1A3B", b: "#FDBD68", c: "#FFFEFD" },
  olive: { bg: "#1A2852", a: "#FECD8C", b: "#24346A", c: "#FFFEFD" },
  gold: { bg: "#FECD8C", a: "#0E1A3B", b: "#FDBD68", c: "#FFFEFD" },
  champagne: { bg: "#FFF4E5", a: "#0E1A3B", b: "#FECD8C", c: "#1A2852" },
};

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function shapes(motif: Motif, t: (typeof tones)[Tone], seed: number) {
  const r = (n: number) => ((seed >> n) & 15) / 15; // 0..1 pseudo-random from seed bits
  const sw = { fill: "none", stroke: t.a, strokeWidth: 1.4 } as const;
  switch (motif) {
    case "arch": {
      const x = 120 + r(0) * 60;
      return (
        <>
          <path d={`M${x} 300V150a80 80 0 0 1 160 0v150`} fill={t.b} />
          <path d={`M${x + 22} 300V158a58 58 0 0 1 116 0v142`} {...sw} />
          <path d={`M${x - 70} 300V190a45 45 0 0 1 90 0v110`} fill="none" stroke={t.c} strokeOpacity=".35" strokeWidth="1" />
          <circle cx={x + 80} cy={70} r={10} fill={t.a} />
          <line x1="0" y1="262" x2="400" y2="262" stroke={t.a} strokeOpacity=".4" />
        </>
      );
    }
    case "sun":
      return (
        <>
          <circle cx={200} cy={210} r={95} fill={t.b} />
          <circle cx={200} cy={210} r={62} fill={t.a} />
          {Array.from({ length: 13 }).map((_, i) => {
            const ang = Math.PI + (i * Math.PI) / 12;
            return <line key={i} x1={200 + Math.cos(ang) * 112} y1={210 + Math.sin(ang) * 112} x2={200 + Math.cos(ang) * (135 + r(i % 8) * 25)} y2={210 + Math.sin(ang) * (135 + r(i % 8) * 25)} stroke={t.a} strokeWidth="1.2" />;
          })}
          <rect x="0" y="210" width="400" height="90" fill={t.bg} />
          <line x1="40" y1="210" x2="360" y2="210" stroke={t.a} />
        </>
      );
    case "wave":
      return (
        <>
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M-10 ${120 + i * 34} C 80 ${90 + i * 34 - r(i) * 30}, 160 ${160 + i * 34}, 250 ${125 + i * 34} S 380 ${100 + i * 34}, 420 ${120 + i * 34}`} fill="none" stroke={i % 2 ? t.a : t.c} strokeOpacity={i % 2 ? 1 : 0.45} strokeWidth={i === 2 ? 2 : 1.2} />
          ))}
          <circle cx={300} cy={70} r={26} fill={t.b} />
        </>
      );
    case "bloom":
      return (
        <>
          {Array.from({ length: 6 }).map((_, i) => {
            const ang = (i * Math.PI) / 3 + r(1);
            return <ellipse key={i} cx={200 + Math.cos(ang) * 46} cy={150 + Math.sin(ang) * 46} rx="50" ry="28" transform={`rotate(${(ang * 180) / Math.PI} ${200 + Math.cos(ang) * 46} ${150 + Math.sin(ang) * 46})`} fill={i % 2 ? t.b : "none"} stroke={t.a} strokeWidth="1.2" />;
          })}
          <circle cx="200" cy="150" r="16" fill={t.a} />
          <path d="M200 166 C 205 220, 190 260, 200 320" stroke={t.a} fill="none" strokeWidth="1.2" />
        </>
      );
    case "lens":
      return (
        <>
          {[110, 86, 62, 38].map((rad, i) => (
            <circle key={rad} cx={200 + r(2) * 20} cy="150" r={rad} fill={i === 1 ? t.b : "none"} stroke={t.a} strokeWidth={i === 3 ? 2 : 1.2} />
          ))}
          {Array.from({ length: 6 }).map((_, i) => {
            const ang = (i * Math.PI) / 3;
            return <line key={i} x1={200 + Math.cos(ang) * 38} y1={150 + Math.sin(ang) * 38} x2={200 + Math.cos(ang + 0.9) * 86} y2={150 + Math.sin(ang + 0.9) * 86} stroke={t.c} strokeOpacity=".5" />;
          })}
        </>
      );
    case "note":
      return (
        <>
          {Array.from({ length: 15 }).map((_, i) => {
            const h = 30 + Math.abs(Math.sin(i * 0.7 + r(3) * 3)) * 150;
            return <rect key={i} x={60 + i * 19} y={230 - h} width="7" height={h} rx="3.5" fill={i % 4 === 0 ? t.a : t.b} />;
          })}
          <line x1="40" y1="240" x2="360" y2="240" stroke={t.a} strokeOpacity=".5" />
          <circle cx="330" cy="60" r="14" fill="none" stroke={t.a} />
        </>
      );
    case "table":
      return (
        <>
          <rect x="40" y="170" width="320" height="16" rx="8" fill={t.b} />
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <circle cx={80 + i * 60} cy={140} r={20} fill="none" stroke={t.a} strokeWidth="1.2" />
              <circle cx={80 + i * 60} cy={140} r={11} fill={i === 2 ? t.a : "none"} stroke={t.a} strokeWidth="1" />
            </g>
          ))}
          <path d="M120 186v80M280 186v80" stroke={t.a} strokeOpacity=".5" />
          <path d="M190 80c10-20 30-20 20 0" fill="none" stroke={t.c} strokeOpacity=".6" />
        </>
      );
    case "tent":
      return (
        <>
          <path d="M40 250 L140 110 L240 250 Z" fill={t.b} />
          <path d="M160 250 L260 90 L360 250 Z" fill="none" stroke={t.a} strokeWidth="1.4" />
          <path d="M260 90 L260 250" stroke={t.a} strokeOpacity=".5" />
          <line x1="20" y1="250" x2="380" y2="250" stroke={t.a} />
          <circle cx="90" cy="70" r="8" fill={t.a} />
        </>
      );
    case "cake":
      return (
        <>
          <rect x="120" y="200" width="160" height="56" rx="4" fill={t.b} />
          <rect x="145" y="150" width="110" height="50" rx="4" fill="none" stroke={t.a} strokeWidth="1.4" />
          <rect x="168" y="108" width="64" height="42" rx="4" fill={t.a} />
          <circle cx="200" cy="90" r="9" fill="none" stroke={t.a} />
          <line x1="80" y1="256" x2="320" y2="256" stroke={t.a} />
        </>
      );
    case "star":
      return (
        <>
          {Array.from({ length: 8 }).map((_, i) => {
            const ang = (i * Math.PI) / 4;
            return <line key={i} x1={200} y1={150} x2={200 + Math.cos(ang) * (i % 2 ? 70 : 120)} y2={150 + Math.sin(ang) * (i % 2 ? 70 : 120)} stroke={t.a} strokeWidth={i % 2 ? 1 : 1.6} />;
          })}
          <circle cx="200" cy="150" r="32" fill={t.b} />
          <circle cx="200" cy="150" r="8" fill={t.a} />
          <circle cx={80 + r(4) * 40} cy={60} r="3" fill={t.c} />
          <circle cx={320} cy={240 - r(5) * 30} r="3" fill={t.c} />
        </>
      );
    case "ring":
      return (
        <>
          <circle cx="165" cy="155" r="70" fill="none" stroke={t.a} strokeWidth="2" />
          <circle cx="235" cy="155" r="70" fill="none" stroke={t.c} strokeOpacity=".6" strokeWidth="2" />
          <path d="M200 96 a70 70 0 0 1 0 118 a70 70 0 0 1 0 -118" fill={t.b} />
          <circle cx="200" cy="80" r="6" fill={t.a} />
        </>
      );
    case "spark":
    default:
      return (
        <>
          {Array.from({ length: 9 }).map((_, i) => (
            <line key={i} x1={60 + i * 34} y1={260} x2={150 + i * 30 + r(i % 8) * 20} y2={60 + r((i + 3) % 8) * 40} stroke={i % 3 === 0 ? t.a : t.b} strokeWidth={i % 3 === 0 ? 1.6 : 1.1} />
          ))}
          <path d="M300 60 l10 18 l18 10 l-18 10 l-10 18 l-10 -18 l-18 -10 l18 -10 Z" fill={t.a} />
        </>
      );
  }
}

export function Plate({
  motif,
  tone = "charcoal",
  seed = "",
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
  motif: Motif;
  tone?: Tone;
  seed?: string;
  className?: string;
  /** Accessible description; omit for decorative use. */
  label?: string;
}) {
  const t = tones[tone];
  // Callers often pass "absolute inset-0"; keep "relative" only when they don't position it themselves.
  const pos = /\b(absolute|fixed|sticky)\b/.test(className ?? "") ? "" : "relative";
  if (photo)
    return (
      <div className={cn(pos, "overflow-hidden bg-navy", className)}>
        <Image src={photo} alt={label ?? ""} fill sizes={sizes} priority={priority} className="object-cover" />
      </div>
    );
  return (
    <div className={cn(pos, "overflow-hidden", className)} style={{ backgroundColor: t.bg }} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        {shapes(motif, t, hash(seed + motif))}
      </svg>
      <div className="grain absolute inset-0 mix-blend-multiply" />
    </div>
  );
}
