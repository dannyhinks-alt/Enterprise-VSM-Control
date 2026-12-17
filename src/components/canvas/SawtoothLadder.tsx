import type { LadderSegment, TerminalPath } from '../../engine/ladder';
import { TIP } from '../../content/tips';
import { fmtDays, fmtDaysLong, fmtHours } from '../../utils/formatters';
import { G } from './layout';

interface Props {
  terminals: TerminalPath[];
  y: number;
  width: number;
  hoursPerDay: number;
  workingDays: number;
}

const LABEL_W = 190;
const SUM_W = 220;
const short = (t: string) => t.split('—')[0].replace(/^Feeder:\s*/, '').trim().slice(0, 24);

/** One sawtooth lane: lead time up, VA touch time down, per stream. */
function Lane({ segs, x0, seg, top, color, days, hoursPerDay, strong }: { segs: LadderSegment[]; x0: number; seg: number; top: number; color: string; days: (s: LadderSegment) => number; hoursPerDay: number; strong: boolean }) {
  return (
    <>
      {segs.map((c, i) => {
        const x = x0 + i * seg;
        const up = seg * 0.76;
        return (
          <g key={c.nodeId}>
            <path d={`M${x},${top} H${x + up} V${top + 22} H${x + seg} V${top}`} fill="none" stroke={color} strokeWidth={strong ? 2.4 : 2} />
            <text x={x + up / 2} y={top - 4} textAnchor="middle" fontSize={10} fontWeight={600} fill={color}>
              {short(c.title)} · {fmtDays(days(c))}
            </text>
            <text x={x + up + (seg - up) / 2} y={top + 34} textAnchor="middle" fontSize={8.5} fill="#64748b">{fmtHours(c.vaDays * hoursPerDay)}</text>
            {c.storeId && (
              <g transform={`translate(${x - 9},${top - 7})`}>
                <rect width={18} height={14} rx={2} fill="white" stroke={c.storeDecouples ? '#7c3aed' : '#dc2626'} strokeWidth={1.5} />
                <text x={9} y={11} textAnchor="middle" fontSize={10} fontWeight={700} fill={c.storeDecouples ? '#7c3aed' : '#dc2626'}>コ</text>
              </g>
            )}
          </g>
        );
      })}
    </>
  );
}

/**
 * Macro Sawtooth Lead-Time Ladder per end item. Grey lane = Critical-Path
 * Total (longest chain, every store ignored). Green lane = the chain that
 * sets the Decoupled Execution Lead Time, right-aligned to the end item: it
 * starts just after the last HEALTHY store (コ) — a red コ means a starving
 * store that no longer decouples.
 */
export function SawtoothLadder({ terminals, y, width, hoursPerDay, workingDays }: Props) {
  const plotW = Math.max(300, width - G.MX * 2 - LABEL_W - SUM_W);
  return (
    <div className="absolute" style={{ left: G.MX, top: y, width: width - G.MX * 2 }} data-testid="sawtooth-ladder">
      <div className="mb-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10.5px] font-semibold uppercase tracking-wide text-slate-400" style={{ height: G.LADDER_HEAD - 8 }}>
        <span>Macro sawtooth lead-time ladder</span>
        <span className="flex items-center gap-1 normal-case tracking-normal text-slate-600" data-tip={TIP.ladderCritical}>
          <span className="inline-block h-0.5 w-5 bg-slate-500" /> Critical-path total
        </span>
        <span className="flex items-center gap-1 normal-case tracking-normal text-emerald-700" data-tip={TIP.ladderDecoupled}>
          <span className="inline-block h-0.5 w-5 bg-emerald-600" /> Decoupled execution (after a healthy コ)
        </span>
      </div>
      {terminals.length === 0 && <div className="text-[12px] text-slate-400">Add or import streams to see the ladder.</div>}
      {terminals.map((t) => {
        const seg = plotW / Math.max(1, t.chain.length, t.decChain.length);
        const decX = plotW - t.decChain.length * seg;
        return (
          <div key={t.nodeId} className="flex items-stretch" style={{ height: G.LADDER_ROW }}>
            <div className="flex shrink-0 flex-col justify-center pr-3" style={{ width: LABEL_W }}>
              <div className="line-clamp-2 text-[12px] font-semibold leading-tight text-slate-900">{t.title}</div>
              <div className="text-[10.5px] text-slate-500">{t.chain.length} streams on critical chain</div>
            </div>
            <svg className="vsm-svg shrink-0" width={plotW} height={G.LADDER_ROW} role="img" aria-label={`Ladder for ${t.title}`}>
              <Lane segs={t.chain} x0={plotW - t.chain.length * seg} seg={seg} top={18} color="#475569" days={(c) => c.leadDays} hoursPerDay={hoursPerDay} strong={false} />
              {decX > 1 && (
                <>
                  <path d={`M0,74 H${decX}`} stroke="#cbd5e1" strokeWidth={1.5} strokeDasharray="3 3" />
                  <text x={decX / 2} y={70} textAnchor="middle" fontSize={9.5} fill="#94a3b8">upstream lead time buffered by stores</text>
                </>
              )}
              <Lane segs={t.decChain} x0={decX} seg={seg} top={74} color="#059669" days={(c) => c.execDays} hoursPerDay={hoursPerDay} strong />
            </svg>
            <div className="flex shrink-0 flex-col justify-center gap-1 pl-3" style={{ width: SUM_W }}>
              <div className="tnum text-[11.5px] text-slate-600" data-tip={TIP.ladderCritical}>
                Critical-path: <b className="text-slate-900">{fmtDaysLong(t.criticalDays, workingDays)}</b>
              </div>
              <div className="tnum text-[11.5px] text-emerald-700" data-tip={TIP.ladderDecoupled}>
                Decoupled exec: <b>{fmtDaysLong(t.decoupledDays, workingDays)}</b>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
