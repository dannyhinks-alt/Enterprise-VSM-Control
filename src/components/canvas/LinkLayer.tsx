import type { MacroState, Selection, StateKey } from '../../engine/types';
import type { MacroAnalysis } from '../../engine/macroEngine';
import type { StoreMetrics } from '../../engine/storeEngine';
import { TIP } from '../../content/tips';
import { fmtDays } from '../../utils/formatters';
import { G, nodeXY, routeEdge } from './layout';
import { StoreGlyph, SupermarketGlyph, TrolleyGlyph } from './Glyphs';

interface Props {
  state: MacroState;
  a: MacroAnalysis;
  stateKey: StateKey;
  width: number;
  height: number;
  selection: Selection | null;
  onSelect: (s: Selection) => void;
}

const STATUS_COLOR: Record<StoreMetrics['status'], string> = { ok: '#059669', idle: '#64748b', starvation: '#dc2626', excess: '#d97706' };

/** All links between macro boxes: striped push arrows, or pull links through a Store / Supermarket (コ). */
export function LinkLayer({ state, a, stateKey, width, height, selection, onSelect }: Props) {
  const byId = new Map(state.nodes.map((n) => [n.id, n] as const));
  const links = state.nodes.flatMap((from) => from.feedsInto.map((to) => ({ from, to: byId.get(to) })).filter((l) => l.to && l.to.id !== from.id));
  const placed: { x: number; y: number }[] = [];
  const routed = links.map((l, i) => {
    const store = state.stores.find((s) => s.fromId === l.from.id && s.toId === l.to!.id);
    const route = routeEdge(l.from, l.to!, i, state.nodes);
    if (store) {
      // Nudge store markers that would sit on top of one another along a shared channel.
      const mid = { ...route.mid };
      while (placed.some((p) => Math.abs(p.x - mid.x) < 78 && Math.abs(p.y - mid.y) < 46)) mid.x += 84;
      placed.push(mid);
      route.mid = mid;
    }
    return { ...l, store, route, sm: store ? a.stores[store.id] : undefined };
  });
  const isSel = (kind: string, id: string) => selection?.kind === kind && selection.id === id && selection.state === stateKey;

  return (
    <>
      <svg className="vsm-svg pointer-events-none absolute left-0 top-0" width={width} height={height} aria-hidden>
        <defs>
          <marker id={`arrow-${stateKey}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="#334155" />
          </marker>
        </defs>
        {routed.map(({ from, to, route, sm }) => (
          <path
            key={`${from.id}-${to!.id}`}
            d={route.d}
            fill="none"
            stroke={sm ? STATUS_COLOR[sm.status] : '#475569'}
            strokeWidth={sm ? 2.2 : 3}
            strokeDasharray={sm ? undefined : '9 5'}
            strokeLinejoin="round"
            opacity={0.85}
            markerEnd={`url(#arrow-${stateKey})`}
          />
        ))}
        {state.conwip.map((c) => {
          const n = byId.get(c.nodeId);
          if (!n) return null;
          const { x, y } = nodeXY(n);
          const bad = a.conwip[c.id]?.status === 'store-starved' || a.conwip[c.id]?.status === 'below-critical';
          return (
            <rect key={c.id} x={x - 11} y={y - 11} width={G.BOX_W + 22} height={G.PROC_H + G.DATA_H + 20} rx={14} fill="none" stroke={bad ? '#dc2626' : '#0891b2'} strokeWidth={2} strokeDasharray="6 4" />
          );
        })}
      </svg>

      {routed.map(({ from, to, route, store, sm }) => {
        if (!store || !sm) return null;
        const color = STATUS_COLOR[sm.status];
        const badge = sm.status === 'starvation' ? '⚠️ Starvation Risk' : sm.status === 'excess' ? '⚠️ Excess WIP' : null;
        return (
          <button
            key={`st-${from.id}-${to!.id}`}
            type="button"
            data-testid={`store-${store.id}`}
            data-tip={`${store.name}: ${badge ? (sm.status === 'starvation' ? TIP.starvation : TIP.excess) : TIP.store}`}
            aria-pressed={isSel('store', store.id)}
            onClick={(e) => {
              e.stopPropagation();
              onSelect({ kind: 'store', id: store.id, state: stateKey });
            }}
            style={{ left: route.mid.x, top: route.mid.y, transform: 'translate(-50%, -50%)', borderColor: color }}
            className={`absolute z-10 flex flex-col items-center rounded-md border-2 bg-white px-1.5 pb-0.5 pt-1 shadow-card ${isSel('store', store.id) ? 'ring-2 ring-blue-500' : ''}`}
          >
            {store.kind === 'supermarket' ? <SupermarketGlyph color={color} size={24} /> : <StoreGlyph color={color} size={22} />}
            <span className="tnum whitespace-nowrap text-[9.5px] font-semibold" style={{ color }}>
              {sm.status === 'idle' ? 'idle' : `${fmtDays(sm.coverDays)} cover`}
            </span>
            {badge && <span className="absolute -top-4 whitespace-nowrap rounded-full px-1.5 text-[9.5px] font-bold text-white" style={{ background: color }}>{badge}</span>}
          </button>
        );
      })}

      {state.conwip.map((c) => {
        const n = byId.get(c.nodeId);
        const cm = a.conwip[c.id];
        if (!n || !cm) return null;
        const { x, y } = nodeXY(n);
        const bad = cm.status === 'store-starved' || cm.status === 'below-critical';
        return (
          <button
            key={`cw-${c.id}`}
            type="button"
            data-testid={`conwip-${c.id}`}
            data-tip={`${c.name}: ${TIP.conwip}${cm.reasons.length ? ` — ${cm.reasons.join(' ')}` : ''}`}
            aria-pressed={isSel('conwip', c.id)}
            onClick={(e) => {
              e.stopPropagation();
              onSelect({ kind: 'conwip', id: c.id, state: stateKey });
            }}
            style={{ left: x - 4, top: y - 28 }}
            className={`absolute z-10 flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10.5px] font-semibold shadow-card ${bad ? 'border-red-300 bg-red-50 text-red-700' : 'border-cyan-300 bg-cyan-50 text-cyan-800'} ${isSel('conwip', c.id) ? 'ring-2 ring-blue-500' : ''}`}
          >
            <TrolleyGlyph size={14} />
            CONWIP {c.trolleys}×{c.unitsPerTrolley} = {cm.wipCap} · {fmtDays(cm.controlledLeadDays)}
            {bad && <span>⚠️</span>}
          </button>
        );
      })}
    </>
  );
}
