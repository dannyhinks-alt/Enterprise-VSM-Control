/** Classic VSM glyphs as tiny inline SVGs (no icon library — zero dependencies). */

/** Supermarket コ: three-sided rack with shelves, open on the left. */
export function SupermarketGlyph({ color = 'currentColor', size = 26 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size * 0.8} viewBox="0 0 30 24" aria-hidden>
      <path d="M3 2 H27 V22 H3 M8 9 H27 M8 15 H27" fill="none" stroke={color} strokeWidth="2.6" strokeLinejoin="round" />
    </svg>
  );
}

/** Inventory / store triangle with an "I". */
export function StoreGlyph({ color = 'currentColor', size = 24 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size * 0.9} viewBox="0 0 26 23" aria-hidden>
      <path d="M13 2 L24 21 H2 Z" fill={color} fillOpacity="0.12" stroke={color} strokeWidth="2" strokeLinejoin="round" />
      <text x="13" y="18.5" textAnchor="middle" fontSize="10" fontWeight="800" fontFamily="Georgia, serif" fill={color}>I</text>
    </svg>
  );
}

/** CONWIP trolley. */
export function TrolleyGlyph({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden>
      <path d="M1.5 3 H4.5 L6.5 13 H16 L18 6 H5.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="8" cy="16.5" r="1.6" fill="currentColor" />
      <circle cx="15" cy="16.5" r="1.6" fill="currentColor" />
    </svg>
  );
}

/** POLCA card. */
export function CardGlyph({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden>
      <rect x="2" y="3" width="12" height="10" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M4.5 6.5 H11.5 M4.5 9.5 H9" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

/** Shared cell / monument (factory roof). */
export function CellGlyph({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden>
      <path d="M2 18 V8 L7 11 V8 L12 11 V4 H17 V18 Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
    </svg>
  );
}
