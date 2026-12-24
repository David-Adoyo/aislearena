/** A string of party bulbs swagged across the top of a section (decorative). */
export function Festoon({ swags = 4 }: { swags?: number }) {
  const w = 1600, sag = 34, per = 7;
  const seg = w / swags;
  let d = "M0 6";
  const bulbs: { x: number; y: number; white: boolean }[] = [];
  for (let i = 0; i < swags; i++) {
    const x0 = i * seg, x1 = x0 + seg;
    d += ` Q${x0 + seg / 2} ${6 + sag * 2} ${x1} 6`;
    for (let k = 1; k < per; k++) {
      const tt = k / per;
      const x = x0 + seg * tt;
      const y = 6 + 2 * (1 - tt) * tt * sag * 2;
      bulbs.push({ x, y, white: (i * per + k) % 3 === 0 });
    }
  }
  return (
    <svg className="festoon w-full" viewBox={`0 0 ${w} 90`} preserveAspectRatio="xMidYMin slice" aria-hidden>
      <path d={d} fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="2" />
      {bulbs.map((b, i) => (
        <g key={i}>
          <rect x={b.x - 1.5} y={b.y - 2} width="3" height="6" fill="rgba(255,255,255,0.6)" />
          <ellipse className={b.white ? "bulb w" : "bulb"} cx={b.x} cy={b.y + 11} rx="6" ry="9" />
        </g>
      ))}
    </svg>
  );
}
