import type { StateKey } from '../../engine/types';
import { useMacro } from '../../state/MacroContext';
import { TIP } from '../../content/tips';
import { fmtDays, fmtHours, fmtPct } from '../../utils/formatters';
import { Badge } from '../ui/Badge';

const COLORS = ['#0ea5e9', '#8b5cf6', '#14b8a6', '#f97316', '#ec4899', '#84cc16', '#6366f1', '#f59e0b'];
const SCALE = 130; // bar spans 0–130% load

export function CellLoadPanel({ k }: { k: StateKey }) {
  const { project, analysis, select } = useMacro();
  const a = analysis[k];
  const s = project[k];
  const color = new Map(s.nodes.map((n, i) => [n.id, COLORS[i % COLORS.length]] as const));
  return (
    <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <div>
        <h3 className="mb-2 text-[13px] font-semibold text-slate-900" data-tip={TIP.cell}>Shared Multi-Route Cell Load · {k === 'current' ? 'Current' : 'Future'} State</h3>
        {s.cells.length === 0 && <p className="text-[12px] text-slate-500">No shared cells yet.</p>}
        <div className="space-y-3">
          {s.cells.map((c) => {
            const m = a.cells[c.id];
            return (
              <button key={c.id} type="button" className="block w-full text-left" onClick={() => select({ kind: 'cell', id: c.id, state: k })}>
                <div className="mb-1 flex items-center justify-between gap-2 text-[12px]">
                  <span className="font-semibold text-slate-800">{c.name}</span>
                  <span className="tnum flex items-center gap-1.5">
                    {fmtHours(m.loadHours)} / {fmtHours(m.hoursPerDay)}
                    <Badge tone={m.status === 'overload' ? 'red' : m.status === 'caution' ? 'amber' : 'green'}>{fmtPct(m.utilPct)}{m.status === 'overload' ? ' Overload' : m.status === 'caution' ? ' Caution' : ''}</Badge>
                    {m.congestionDays > 0.05 && <Badge tone="red" tip={TIP.congestion}>+{fmtDays(m.congestionDays)}</Badge>}
                  </span>
                </div>
                <div className="relative flex h-4 w-full overflow-hidden rounded bg-slate-100">
                  {m.contributors.map((x) => (
                    <div key={x.nodeId} title={`${x.title}: ${fmtHours(x.runHours + x.coHours)}`} style={{ width: `${(((x.runHours + x.coHours) / m.hoursPerDay) * 100 * 100) / SCALE}%`, background: color.get(x.nodeId) }} />
                  ))}
                  <div className="absolute top-0 h-full w-0.5 bg-amber-600" style={{ left: `${(85 * 100) / SCALE}%` }} />
                  <div className="absolute top-0 h-full w-0.5 bg-red-700" style={{ left: `${(100 * 100) / SCALE}%` }} />
                </div>
              </button>
            );
          })}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10.5px] text-slate-500">
          {s.nodes.filter((n) => n.routings.length).map((n) => (
            <span key={n.id} className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-sm" style={{ background: color.get(n.id) }} />{n.title.split('—')[0].trim()}</span>
          ))}
          <span>| amber line 85% · red line 100%</span>
        </div>
      </div>
      <div>
        <h3 className="mb-2 text-[13px] font-semibold text-slate-900" data-tip={TIP.polca}>Tactical POLCA loops</h3>
        {a.polca.length === 0 && <p className="text-[12px] text-slate-500">No POLCA loops. Select a cell and add one to pace a shared pair.</p>}
        <ul className="space-y-1.5 text-[12px]">
          {a.polca.map((p) => (
            <li key={p.id}>
              <button type="button" className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-100 px-2 py-1.5 text-left hover:bg-slate-50" onClick={() => select({ kind: 'polca', id: p.id, state: k })}>
                <span className="text-slate-700">{p.nameA} ↔ {p.nameB}</span>
                <span className="tnum flex shrink-0 items-center gap-1">
                  {p.cards} / {p.recommendedCards} cards
                  <Badge tone={p.status === 'overload' ? 'red' : p.status === 'caution' ? 'amber' : 'pink'}>{fmtPct(p.aggregateLoadPct)}</Badge>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
