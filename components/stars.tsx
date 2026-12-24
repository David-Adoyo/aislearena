/** Five stars filled to the nearest half. Decorative: the label carries the value for screen readers. */
export function Stars({ value, label, className = "" }: { value: number; label: string; className?: string }) {
  const r = Math.round(value * 2) / 2;
  return (
    <span className={`inline-flex items-center text-apricot ${className}`} role="img" aria-label={label}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="0 0 20 20" className="h-4 w-4" aria-hidden>
          <defs><linearGradient id={`half-${i}`}><stop offset="50%" stopColor="currentColor" /><stop offset="50%" stopColor="currentColor" stopOpacity="0.25" /></linearGradient></defs>
          <path d="M10 1.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L10 14.9l-5.2 2.8 1-5.9L1.5 7.7l5.9-.8z"
            fill={r >= i ? "currentColor" : r >= i - 0.5 ? `url(#half-${i})` : "currentColor"} fillOpacity={r >= i - 0.5 ? 1 : 0.25} />
        </svg>
      ))}
    </span>
  );
}
