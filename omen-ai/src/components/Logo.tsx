import { useId } from "react";

/** The OMEN sigil: a hexagonal frame enclosing a split "all-seeing" eye and a diamond core. */
export function OmenMark({ size = 36, className = "" }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`g-${id}`} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--accent)" />
          <stop offset="0.6" stopColor="var(--accent-2)" />
          <stop offset="1" stopColor="#ef4444" />
        </linearGradient>
        <filter id={`f-${id}`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g filter={`url(#f-${id})`} stroke={`url(#g-${id})`} strokeLinejoin="round">
        <path d="M32 4 56 18v28L32 60 8 46V18L32 4Z" strokeWidth="3" />
        <path d="M32 13 48 22.5v19L32 51 16 41.5v-19L32 13Z" strokeWidth="1.2" opacity="0.45" />
        <path d="M13 32c5.5-8 12-12 19-12s13.5 4 19 12c-5.5 8-12 12-19 12s-13.5-4-19-12Z" strokeWidth="2.6" />
        <path d="M32 8v8M32 48v8" strokeWidth="2.6" strokeLinecap="round" />
      </g>
      <path d="m32 24 8 8-8 8-8-8 8-8Z" fill={`url(#g-${id})`} />
      <circle cx="32" cy="32" r="2.4" fill="var(--bg)" />
    </svg>
  );
}

export function OmenLogo({ size = 36, showText = true, className = "" }: { size?: number; showText?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <OmenMark size={size} />
      {showText && (
        <span className="font-display font-bold tracking-[0.18em] text-fg" style={{ fontSize: size * 0.46 }}>
          OMEN<span className="text-gradient"> AI</span>
        </span>
      )}
    </span>
  );
}
