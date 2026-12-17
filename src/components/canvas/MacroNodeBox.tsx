import type { ReactNode } from 'react';
import type { MacroNode } from '../../engine/types';
import { TIER_LABEL } from '../../engine/types';
import type { NodeMetrics } from '../../engine/macroEngine';
import { TIP } from '../../content/tips';
import { fmtDays, fmtDaysLong, fmtDelta, fmtHours, fmtNum, fmtPct } from '../../utils/formatters';
import { G, nodeXY } from './layout';

interface Props {
  node: MacroNode;
  m: NodeMetrics;
  /** Current-state counterpart (Split Diff only) for Δ chips. */
  base?: { node: MacroNode; m: NodeMetrics };
  selected: boolean;
  highlighted: boolean;
  locked: boolean;
  workingDays: number;
  onSelect: () => void;
}

const TIER_TONE: Record<MacroNode['tier'], string> = {
  child: 'bg-sky-100 text-sky-800',
  subcomponent: 'bg-indigo-100 text-indigo-800',
  feeder: 'bg-teal-100 text-teal-800',
  subassembly: 'bg-violet-100 text-violet-800',
  module: 'bg-fuchsia-100 text-fuchsia-800',
  runner: 'bg-emerald-100 text-emerald-800',
  bespoke: 'bg-orange-100 text-orange-800',
};

function Delta({ cur, base, unit, lowerBetter = true }: { cur: number; base?: number; unit: 'days' | 'pct'; lowerBetter?: boolean }) {
  if (base === undefined) return null;
  const d = cur - base;
  if (Math.abs(d) < 0.005) return null;
  const good = lowerBetter ? d < 0 : d > 0;
  return <span className={`ml-1 rounded px-1 text-[9.5px] font-bold ${good ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>{fmtDelta(d, unit)}</span>;
}

function Row({ k, tip, children }: { k: string; tip: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-2 border-b border-dashed border-slate-100 py-[3px] last:border-0" data-tip={tip}>
      <span className="shrink-0 text-[10.5px] text-slate-500">{k}</span>
      <span className="tnum min-w-0 truncate text-right text-[11.5px] font-semibold text-slate-800">{children}</span>
    </div>
  );
}

/** ONE Macro Process Box + ONE Macro Data Box for a whole value stream. */
export function MacroNodeBox({ node, m, base, selected, highlighted, locked, workingDays, onSelect }: Props) {
  const { x, y } = nodeXY(node);
  const bnTone = node.bottleneckUtilPct > 100 ? 'text-red-700' : node.bottleneckUtilPct > 85 ? 'text-amber-700' : 'text-slate-800';
  const ring = selected ? 'ring-2 ring-blue-500' : highlighted ? 'ring-2 ring-amber-400' : 'ring-1 ring-slate-300';
  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label={`${node.title} macro stream`}
      data-testid={`node-${node.id}`}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSelect())}
      style={{ left: x, top: y, width: G.BOX_W }}
      className={`absolute cursor-pointer rounded-lg bg-white shadow-card transition-shadow hover:shadow-pop ${ring}`}
    >
      <div className="flex flex-col justify-between rounded-t-lg border-b-2 border-slate-800 px-2.5 py-1.5" style={{ height: G.PROC_H }} data-tip={TIP.processBox}>
        <div className="flex items-center justify-between gap-1">
          <span className={`rounded px-1.5 py-px text-[9.5px] font-bold uppercase tracking-wide ${TIER_TONE[node.tier]}`}>{TIER_LABEL[node.tier]}</span>
          {m.congestionDays > 0.05 && (
            <span className="rounded bg-red-50 px-1 text-[9.5px] font-bold text-red-700" data-tip={TIP.congestion}>
              +{fmtDays(m.congestionDays)} queue
            </span>
          )}
        </div>
        <div className="line-clamp-2 text-[12.5px] font-semibold leading-tight text-slate-900">{node.title}</div>
        {node.source ? (
          <div className="truncate rounded bg-violet-50 px-1 text-[9.5px] font-medium text-violet-700" data-tip={TIP.sourceBadge} data-testid="source-badge">
            {node.source.fileName} · {node.source.stepCount} steps rolled up
          </div>
        ) : (
          <div className="truncate text-[10px] text-slate-500">{node.role}</div>
        )}
      </div>
      <div className="px-2.5 py-1" style={{ height: G.DATA_H - 2 }}>
        <Row k="Total LT" tip={TIP.totalLead}>
          {fmtDaysLong(m.effTotalDays, workingDays)}
          <Delta cur={m.effTotalDays} base={base?.m.effTotalDays} unit="days" />
        </Row>
        <Row k={locked ? 'Exec LT 🔒' : 'Exec LT'} tip={locked ? TIP.controlledLead : TIP.execLead}>
          <span className={locked ? 'text-cyan-700' : undefined}>{fmtDays(m.effExecDays)}</span>
          <Delta cur={m.effExecDays} base={base?.m.effExecDays} unit="days" />
        </Row>
        <Row k="VA · PCE" tip={`${TIP.va} ${TIP.pce}`}>
          {fmtHours(node.vaHours)} · {fmtPct(m.pcePct, m.pcePct < 10 ? 1 : 0)}
          <Delta cur={m.pcePct} base={base?.m.pcePct} unit="pct" lowerBetter={false} />
        </Row>
        <Row k="RTY" tip={TIP.rty}>
          {fmtPct(node.rtyPct, 1)}
          <Delta cur={node.rtyPct} base={base?.node.rtyPct} unit="pct" lowerBetter={false} />
        </Row>
        <Row k="Bottleneck" tip={TIP.bottleneck}>
          <span className={bnTone}>
            {node.bottleneckName} · {fmtPct(node.bottleneckUtilPct)}
          </span>
        </Row>
        <Row k="Demand" tip={TIP.demand}>
          {fmtNum(node.annualDemand, 0)}/yr · {fmtNum(m.dailyDemand, m.dailyDemand < 1 ? 3 : 1)}/d
        </Row>
      </div>
    </div>
  );
}
