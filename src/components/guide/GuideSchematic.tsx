import type { KeyboardEvent } from 'react';
import { HOTSPOTS } from '../../content/guideContent';

interface Props {
  active: string;
  onPick: (id: string) => void;
}

/** Interactive schematic: Lean-VSM files → single-box roll-up → tiers → コ store → CONWIP / POLCA → ladder. */
export function GuideSchematic({ active, onPick }: Props) {
  const hot = (id: string) => ({
    role: 'button' as const,
    tabIndex: 0,
    'aria-label': HOTSPOTS.find((h) => h.id === id)?.title,
    onClick: () => onPick(id),
    onKeyDown: (e: KeyboardEvent) => (e.key === 'Enter' || e.key === ' ') && onPick(id),
    style: { cursor: 'pointer' },
    opacity: active === id ? 1 : 0.78,
  });
  const ring = (id: string) => (active === id ? '#2563eb' : 'transparent');
  return (
    <svg viewBox="0 0 760 330" className="vsm-svg h-auto w-full" role="group" aria-label="Architecture schematic" data-testid="guide-schematic">
      <defs>
        <marker id="g-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10z" fill="#475569" /></marker>
      </defs>
      {/* Lean-VSM files */}
      <g {...hot('files')}>
        <rect x="8" y="22" width="150" height="150" rx="12" fill="#f8fafc" stroke={ring('files')} strokeWidth="2.5" />
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${24 + i * 10},${40 + i * 30})`}>
            <rect width="104" height="40" rx="5" fill="white" stroke="#7c3aed" strokeWidth="1.5" />
            <text x="8" y="16" fontSize="10" fontWeight="700" fill="#5b21b6">stream-{i + 1}.vsm.json</text>
            {Array.from({ length: 9 }, (_, j) => <rect key={j} x={8 + j * 10} y="24" width="7" height="8" rx="1" fill="#c4b5fd" />)}
          </g>
        ))}
        <text x="83" y="162" textAnchor="middle" fontSize="10.5" fill="#475569">Lean-VSM: 15–25 steps each</text>
      </g>
      <path d="M160,95 H205" stroke="#475569" strokeWidth="2" markerEnd="url(#g-arrow)" />
      {/* Roll-up funnel */}
      <g {...hot('rollup')}>
        <rect x="207" y="40" width="112" height="110" rx="12" fill="#f5f3ff" stroke={ring('rollup')} strokeWidth="2.5" />
        <path d="M222,58 H304 L276,98 V128 H250 V98 Z" fill="#ddd6fe" stroke="#7c3aed" strokeWidth="1.5" />
        <text x="263" y="144" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#5b21b6">Single-box roll-up</text>
      </g>
      <path d="M321,95 H360" stroke="#475569" strokeWidth="2" markerEnd="url(#g-arrow)" />
      {/* Tiers */}
      <g {...hot('tiers')}>
        <rect x="362" y="10" width="390" height="176" rx="12" fill="#f8fafc" stroke={ring('tiers')} strokeWidth="2.5" />
        {[
          ['Child parts', 380, 30], ['Sub-comp', 380, 110], ['Sub-assy', 505, 70], ['Runner', 640, 30], ['Bespoke', 640, 110],
        ].map(([t, x, y]) => (
          <g key={t as string} transform={`translate(${x},${y})`}>
            <rect width="92" height="48" rx="6" fill="white" stroke="#0f172a" strokeWidth="1.5" />
            <rect width="92" height="16" rx="6" fill="#0f172a" />
            <text x="46" y="12" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="white">{t as string}</text>
            <text x="8" y="32" fontSize="8.5" fill="#475569">LT · PCE · RTY</text>
            <text x="8" y="43" fontSize="8.5" fill="#475569">Bottleneck · Demand</text>
          </g>
        ))}
        <path d="M472,54 H630" stroke="#475569" strokeWidth="2" strokeDasharray="7 4" markerEnd="url(#g-arrow)" />
        <path d="M472,134 C490,134 490,94 503,94" stroke="#475569" strokeWidth="2" strokeDasharray="7 4" markerEnd="url(#g-arrow)" />
        <path d="M597,94 C615,94 615,134 638,134" stroke="#059669" strokeWidth="2" markerEnd="url(#g-arrow)" />
      </g>
      {/* Store */}
      <g {...hot('store')} transform="translate(604,103)">
        <rect x="-16" y="-14" width="34" height="30" rx="5" fill="white" stroke={active === 'store' ? '#2563eb' : '#059669'} strokeWidth="2" />
        <path d="M-9,-8 H11 V10 H-9 M-5,-2 H11 M-5,4 H11" fill="none" stroke="#059669" strokeWidth="2" />
      </g>
      {/* CONWIP */}
      <g {...hot('conwip')}>
        <rect x="632" y="20" width="108" height="66" rx="12" fill="none" stroke={active === 'conwip' ? '#2563eb' : '#0891b2'} strokeWidth="2" strokeDasharray="6 4" />
        <rect x="642" y="-0" width="88" height="18" rx="9" fill="#ecfeff" stroke="#0891b2" />
        <text x="686" y="13" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#155e75">CONWIP 5×4</text>
      </g>
      {/* Cells + POLCA */}
      <g {...hot('polca')}>
        <rect x="362" y="200" width="390" height="60" rx="12" fill="#fdf2f8" stroke={ring('polca')} strokeWidth="2.5" />
        {[['5-axis', 390], ['Paint', 520], ['Test', 650]].map(([t, x]) => (
          <g key={t as string} transform={`translate(${x},210)`}>
            <rect width="78" height="24" rx="5" fill="white" stroke="#334155" />
            <text x="39" y="16" textAnchor="middle" fontSize="9.5" fill="#0f172a">{t as string}</text>
          </g>
        ))}
        <path d="M429,234 C429,256 559,256 559,234" fill="none" stroke="#db2777" strokeWidth="2" strokeDasharray="5 4" />
        <path d="M559,234 C559,256 689,256 689,234" fill="none" stroke="#db2777" strokeWidth="2" strokeDasharray="5 4" />
      </g>
      {/* Ladder */}
      <g {...hot('ladder')}>
        <rect x="8" y="200" width="340" height="120" rx="12" fill="#f0fdf4" stroke={ring('ladder')} strokeWidth="2.5" />
        <path d="M24,236 H74 V256 H94 V236 H144 V256 H164 V236 H214 V256 H234 V236 H300 V256 H330" fill="none" stroke="#64748b" strokeWidth="2" />
        <path d="M24,286 H74 V302 H94 V286 H144 V302 H164" fill="none" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 3" />
        <path d="M164,286 H214 V302 H234 V286 H300 V302 H330" fill="none" stroke="#059669" strokeWidth="2.5" />
        <text x="157" y="282" fontSize="11" fontWeight="700" fill="#7c3aed">コ</text>
        <text x="24" y="224" fontSize="10.5" fontWeight="700" fill="#334155">Critical path (grey) vs decoupled execution (green)</text>
      </g>
    </svg>
  );
}
