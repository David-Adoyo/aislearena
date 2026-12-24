import { cn } from "@/lib/cn";

/**
 * Cut-paper collage art, in the spirit of hand-made festival posters: flat abstract shapes
 * (sun, leaf sprays, an acacia, scalloped blobs, kanga triangles) in the brand colours, with
 * slightly irregular, hand-cut edges and a paper grain. Purely decorative and abstract —
 * never people or scenes; all photography on the site stays real.
 */

const C = {
  saffron: "#F6B72F",
  amber: "#E9A514",
  cream: "#FFF6E0",
  slate: "#2B3F7A",
  sky: "#8FA2D4",
  navy: "#0E1A3B",
};

/** Circle with a scalloped (cloud-like) edge. */
function scallop(cx: number, cy: number, r: number, bumps: number) {
  const pts: string[] = [];
  for (let i = 0; i < bumps; i++) {
    const a0 = (i / bumps) * Math.PI * 2;
    const a1 = ((i + 1) / bumps) * Math.PI * 2;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const br = (Math.PI * r) / bumps;
    if (i === 0) pts.push(`M${x0.toFixed(1)} ${y0.toFixed(1)}`);
    pts.push(`A${br.toFixed(1)} ${br.toFixed(1)} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`);
  }
  return pts.join(" ") + "Z";
}

/** Ring of triangular rays around a centre (a kanga-print sun). */
function rays(cx: number, cy: number, r0: number, r1: number, n: number) {
  let d = "";
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const w = Math.PI / n * 0.55;
    const p = (ang: number, rr: number) => `${(cx + rr * Math.cos(ang)).toFixed(1)} ${(cy + rr * Math.sin(ang)).toFixed(1)}`;
    d += `M${p(a - w, r0)}L${p(a, r1)}L${p(a + w, r0)}Z`;
  }
  return d;
}

const LEAF = "M0 0C26-30 82-34 120 0C82 34 26 30 0 0Z";

function Spray({ x, y, s, rot, fill }: { x: number; y: number; s: number; rot: number; fill: string }) {
  const leaves = [
    [0, -38], [40, -38], [80, -38], [120, -38],
    [20, 38], [60, 38], [100, 38],
  ] as const;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} fill={fill}>
      <path d="M0 0C60 -4 120 -2 190 8" stroke={fill} strokeWidth="7" fill="none" strokeLinecap="round" />
      {leaves.map(([lx, a], i) => (
        <path key={i} d={LEAF} transform={`translate(${lx + 10} 2) rotate(${a}) scale(0.62)`} />
      ))}
      <path d={LEAF} transform="translate(186 8) rotate(6) scale(0.7)" />
    </g>
  );
}

function Acacia({ x, y, s, fill }: { x: number; y: number; s: number; fill: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
      <path d="M-210 -8C-170 -62 -60 -84 0 -80C80 -86 190 -60 220 -6C160 10 60 4 0 6C-70 8 -160 14 -210 -8Z" />
      <path d="M-14 4L-10 150L12 150L14 4L60 0L16 -10L4 2L-6 -8L-60 2Z" />
      <path d="M-4 40L-90 2L-80 -2L0 30Z" />
      <path d="M4 60L110 4L118 10L8 76Z" />
    </g>
  );
}

function Kanga({ x, y, s, fill }: { x: number; y: number; s: number; fill: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
      {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${i * 44} 40L${i * 44 + 22} 0L${i * 44 + 44} 40Z`} />)}
      {[0, 1, 2, 3].map((i) => <circle key={i} cx={i * 44 + 44} cy="56" r="7" />)}
    </g>
  );
}

/**
 * The hero composition: shapes crowd the edges and leave the middle clear for a centred headline.
 * `variant` reshuffles the arrangement so bands on the same page don't repeat.
 */
export function Collage({ variant = "hero", className, sheer = false }: { variant?: "hero" | "band" | "slim"; className?: string; sheer?: boolean }) {
  return (
    <svg data-sheer={sheer || undefined} aria-hidden viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className={cn("pointer-events-none absolute inset-0 h-full w-full", className)}>
      <defs>
        {/* Hand-cut edges: a gentle wobble on every shape. */}
        <filter id={`cut-${variant}`} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed={variant === "hero" ? 3 : 11} result="t" />
          <feDisplacementMap in="SourceGraphic" in2="t" scale="9" />
        </filter>
        {/* Paper grain on the shapes. */}
        <filter id={`grain-${variant}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9 0.4" numOctaves="3" seed="5" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.18 0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
      </defs>
      <g filter={`url(#cut-${variant})`}>
        {variant === "hero" && (
          <>
            <g className="cl-cloud"><path d={scallop(150, 760, 230, 14)} fill={C.slate} /></g>
            <g className="cl-sun">
              <circle cx="1390" cy="170" r="150" fill={C.saffron} />
              <g className="cl-rays"><path d={rays(1390, 170, 170, 250, 18)} fill={C.amber} /></g>
              <circle cx="1390" cy="170" r="62" fill={C.navy} />
            </g>
            <g className="cl-sway"><Spray x={-40} y={170} s={1.5} rot={18} fill={C.sky} /></g>
            <g className="cl-sway cl-sway-b"><Spray x={1640} y={720} s={1.4} rot={200} fill={C.saffron} /></g>
            <Acacia x={1330} y={760} s={1.05} fill={C.slate} />
            <g className="cl-cloud cl-cloud-b"><path d={scallop(560, 930, 150, 11)} fill={C.amber} /></g>
            <Kanga x={70} y={40} s={1.3} fill={C.cream} />
            <circle cx="1090" cy="830" r="44" fill={C.cream} />
            <circle cx="330" cy="420" r="26" fill={C.saffron} />
          </>
        )}
        {variant === "band" && (
          <>
            <circle cx="200" cy="200" r="170" fill={C.saffron} />
            <path d={rays(200, 200, 190, 270, 16)} fill={C.amber} />
            <path d={scallop(1450, 150, 200, 13)} fill={C.slate} />
            <Spray x={1650} y={560} s={1.6} rot={160} fill={C.sky} />
            <Acacia x={260} y={820} s={0.9} fill={C.slate} />
            <Kanga x={1180} y={800} s={1.2} fill={C.saffron} />
            <circle cx="820" cy="60" r="30" fill={C.cream} />
          </>
        )}
        {variant === "slim" && (
          <>
            <circle cx="1450" cy="120" r="210" fill={C.saffron} />
            <path d={rays(1450, 120, 230, 320, 20)} fill={C.amber} />
            <Spray x={-30} y={700} s={1.5} rot={-20} fill={C.sky} />
            <path d={scallop(80, 60, 170, 12)} fill={C.slate} />
            <Kanga x={1120} y={760} s={1.1} fill={C.cream} />
          </>
        )}
      </g>
      {!sheer && <rect width="1600" height="900" fill="#000" filter={`url(#grain-${variant})`} opacity="0.6" />}
    </svg>
  );
}
