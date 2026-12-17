import type { MacroState, Selection, StateKey } from '../../engine/types';
import type { MacroAnalysis } from '../../engine/macroEngine';
import { CAUTION_PCT } from '../../engine/cellEngine';
import { TIP } from '../../content/tips';
import { fmtDays, fmtPct } from '../../utils/formatters';
import { G, cellX } from './layout';
import { CardGlyph, CellGlyph } from './Glyphs';

interface Props {
  state: MacroState;
  a: MacroAnalysis;
  stateKey: StateKey;
  y: number;
  width: number;
  selection: Selection | null;
  onSelect: (s: Selection) => void;
}

const TONE = {
  ok: { bar: 'bg-emerald-500', text: 'text-emerald-700', border: 'border-slate-300' },
  caution: { bar: 'bg-amber-500', text: 'text-amber-700', border: 'border-amber-400' },
  overload: { bar: 'bg-red-600', text: 'text-red-700', border: 'border-red-500' },
};

/** Shared multi-route cells (monuments) with load bars, and Tactical POLCA card loops between paired cells. */
export function CellBand({ state, a, stateKey, y, width, selection, onSelect }: Props) {
  if (!state.cells.length) return null;
  const idx = new Map(state.cells.map((c, i) => [c.id, i] as const));
  const sel = (kind: string, id: string) => selection?.kind === kind && selection.id === id && selection.state === stateKey;
  return (
    <>
      <div className="absolute text-[10.5px] font-semibold uppercase tracking-wide text-slate-400" style={{ left: G.MX, top: y - 18 }}>
        Shared multi-route cells &amp; POLCA loops
      </div>
      <svg className="vsm-svg pointer-events-none absolute left-0" style={{ top: y }} width={width} height={G.CELL_H + G.POLCA_DEPTH + 10} aria-hidden>
        {state.polca.map((p, k) => {
          const ia = idx.get(p.cellA);
          const ib = idx.get(p.cellB);
          if (ia === undefined || ib === undefined) return null;
          const x1 = cellX(ia) + G.CELL_W / 2;
          const x2 = cellX(ib) + G.CELL_W / 2;
          const depth = G.CELL_H + 34 + (k % 3) * 14;
          const pm = a.polca.find((x) => x.id === p.id);
          const color = pm?.status === 'overload' ? '#dc2626' : pm?.status === 'caution' ? '#d97706' : '#db2777';
          return <path key={p.id} d={`M${x1},${G.CELL_H} C${x1},${depth} ${x2},${depth} ${x2},${G.CELL_H}`} fill="none" stroke={color} strokeWidth={2} strokeDasharray="5 4" />;
        })}
      </svg>
      {state.cells.map((c, i) => {
        const m = a.cells[c.id];
        if (!m) return null;
        const t = TONE[m.status];
        return (
          <button
            key={c.id}
            type="button"
            data-testid={`cell-${c.id}`}
            data-tip={`${c.name}: ${TIP.cell}`}
            aria-pressed={sel('cell', c.id)}
            onClick={(e) => {
              e.stopPropagation();
              onSelect({ kind: 'cell', id: c.id, state: stateKey });
            }}
            style={{ left: cellX(i), top: y, width: G.CELL_W, height: G.CELL_H }}
            className={`absolute flex flex-col justify-between rounded-lg border-2 bg-white px-2.5 py-1.5 text-left shadow-card ${t.border} ${sel('cell', c.id) ? 'ring-2 ring-blue-500' : ''}`}
          >
            <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-900">
              <CellGlyph size={15} />
              <span className="truncate">{c.name}</span>
            </div>
            <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div className={`h-full ${t.bar}`} style={{ width: `${Math.min(100, m.utilPct / 1.2)}%` }} />
              <div className="absolute top-0 h-full w-px bg-amber-600" style={{ left: `${CAUTION_PCT / 1.2}%` }} />
              <div className="absolute top-0 h-full w-px bg-red-700" style={{ left: `${100 / 1.2}%` }} />
            </div>
            <div className="flex items-center justify-between gap-1 whitespace-nowrap text-[10.5px]">
              <span className={`tnum font-bold ${t.text}`}>
                {fmtPct(m.utilPct)} load{m.status === 'overload' ? ' · ⚠️ Overload' : m.status === 'caution' ? ' · ⚠️ Caution' : ''}
              </span>
              <span className="tnum text-slate-500" data-tip={TIP.congestion}>{m.congestionDays > 0.05 ? `+${fmtDays(m.congestionDays)} queue` : `${m.contributors.length} streams`}</span>
            </div>
          </button>
        );
      })}
      {state.polca.map((p, k) => {
        const ia = idx.get(p.cellA);
        const ib = idx.get(p.cellB);
        const pm = a.polca.find((x) => x.id === p.id);
        if (ia === undefined || ib === undefined || !pm) return null;
        const cx = (cellX(ia) + cellX(ib)) / 2 + G.CELL_W / 2;
        const depth = G.CELL_H + 34 + (k % 3) * 14;
        const warn = pm.status !== 'ok' || pm.deck === 'tight';
        return (
          <button
            key={`pl-${p.id}`}
            type="button"
            data-testid={`polca-${p.id}`}
            data-tip={`POLCA ${pm.nameA} ↔ ${pm.nameB}: ${TIP.polca}`}
            aria-pressed={sel('polca', p.id)}
            onClick={(e) => {
              e.stopPropagation();
              onSelect({ kind: 'polca', id: p.id, state: stateKey });
            }}
            style={{ left: cx, top: y + depth - 18, transform: 'translateX(-50%)' }}
            className={`absolute z-10 flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10.5px] font-semibold shadow-card ${warn ? 'border-amber-300 bg-amber-50 text-amber-800' : 'border-pink-300 bg-pink-50 text-pink-700'} ${sel('polca', p.id) ? 'ring-2 ring-blue-500' : ''}`}
          >
            <CardGlyph />
            POLCA {pm.cards} cards · {fmtPct(pm.aggregateLoadPct)}
            {warn && ' ⚠️'}
          </button>
        );
      })}
    </>
  );
}
