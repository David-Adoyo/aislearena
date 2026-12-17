import Image from "next/image";

/** Hero photo plus thumbnails for uploaded listing or event photos. */
export function Gallery({ photos, className = "" }: { photos: { src: string; alt: string }[]; className?: string }) {
  const [first, ...rest] = photos;
  if (!first) return null;
  return (
    <div className={className}>
      <div className="relative aspect-[16/9] overflow-hidden rounded-[var(--radius-xl)] bg-navy">
        <Image src={first.src} alt={first.alt} fill priority sizes="(min-width: 1024px) 66vw, 100vw" className="object-cover" />
      </div>
      {rest.length > 0 && (
        <ul className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-6">
          {rest.slice(0, 11).map((p) => (
            <li key={p.src} className="relative aspect-square overflow-hidden rounded-xl bg-navy">
              <a href={p.src} target="_blank" rel="noopener"><Image src={p.src} alt={p.alt} fill sizes="120px" className="object-cover" /></a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
