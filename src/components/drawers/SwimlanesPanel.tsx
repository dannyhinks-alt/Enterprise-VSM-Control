import type { StateKey } from '../../engine/types';
import { TIER_LABEL } from '../../engine/types';
import { useMacro } from '../../state/MacroContext';
import { fmtDays, fmtPct } from '../../utils/formatters';

/** Cross-Functional Swimlanes: each owning function is a lane; its streams sit in their tier column. */
export function SwimlanesPanel({ k }: { k: StateKey }) {
  const { project, analysis, select } = useMacro();
  const s = project[k];
  const a = analysis[k];
  const lanes = [...new Set(s.nodes.map((n) => n.owner || 'Unassigned'))];
  const cols = s.nodes.length ? Math.max(...s.nodes.map((n) => n.col)) + 1 : 1;
  const maxLead = Math.max(1, ...s.nodes.map((n) => a.nodes[n.id]?.effTotalDays ?? 0));
  return (
    <div>
      <h3 className="mb-2 text-[13px] font-semibold text-slate-900">Cross-Functional Swimlanes · {k === 'current' ? 'Current' : 'Future'} State</h3>
      <div className="overflow-x-auto">
        <div className="grid min-w-[640px] gap-px rounded-lg bg-slate-200" style={{ gridTemplateColumns: `140px repeat(${cols}, minmax(120px, 1fr))` }}>
          {lanes.map((lane) => (
            <div key={lane} className="contents">
              <div className="flex items-center bg-slate-50 px-2 py-2 text-[11.5px] font-semibold text-slate-700">{lane}</div>
              {Array.from({ length: cols }, (_, c) => {
                const here = s.nodes.filter((n) => (n.owner || 'Unassigned') === lane && n.col === c);
                return (
                  <div key={c} className="space-y-1 bg-white p-1.5">
                    {here.map((n) => {
                      const m = a.nodes[n.id];
                      return (
                        <button key={n.id} type="button" onClick={() => select({ kind: 'node', id: n.id, state: k })} className="block w-full rounded-md border border-slate-200 px-1.5 py-1 text-left hover:border-blue-400">
                          <div className="truncate text-[11px] font-semibold text-slate-800">{n.title.split('—')[0].trim()}</div>
                          <div className="text-[9.5px] text-slate-500">{TIER_LABEL[n.tier]}</div>
                          <div className="mt-0.5 h-1.5 w-full rounded-full bg-slate-100">
                            <div className="h-full rounded-full bg-slate-500" style={{ width: `${Math.max(3, (m.effTotalDays / maxLead) * 100)}%` }} />
                          </div>
                          <div className="tnum mt-0.5 flex justify-between text-[9.5px] text-slate-500">
                            <span>{fmtDays(m.effTotalDays)}</span>
                            <span>PCE {fmtPct(m.pcePct, 1)}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      {lanes.length === 0 && <p className="text-[12px] text-slate-500">No streams yet.</p>}
    </div>
  );
}
