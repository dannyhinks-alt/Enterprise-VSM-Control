import type { StateKey } from '../../engine/types';
import { useMacro } from '../../state/MacroContext';
import { TIP } from '../../content/tips';
import { fmtDays, fmtNum, fmtUnits } from '../../utils/formatters';
import { Badge } from '../ui/Badge';

export function StoreSizingTable({ k }: { k: StateKey }) {
  const { project, analysis, select } = useMacro();
  const s = project[k];
  const title = (id: string) => s.nodes.find((n) => n.id === id)?.title.split('—')[0].trim() ?? '?';
  const rows = s.stores.map((st) => ({ st, m: analysis[k].stores[st.id] })).filter((r) => r.m);
  const th = 'px-2 py-1 font-medium whitespace-nowrap';
  return (
    <div>
      <h3 className="mb-2 text-[13px] font-semibold text-slate-900">Store &amp; Supermarket Sizing Table · {k === 'current' ? 'Current' : 'Future'} State</h3>
      {rows.length === 0 ? (
        <p className="text-[12px] text-slate-500">No stores yet. Select a stream and use “+ コ Store” on one of its links.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-[11.5px]">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className={th}>Store</th><th className={th}>Link</th>
                <th className={`${th} text-right`} data-tip="Downstream daily consumption">Demand/d</th>
                <th className={`${th} text-right`} data-tip={TIP.replenLead}>Replen LT</th>
                <th className={`${th} text-right`} data-tip={TIP.cycleStock}>Cycle</th>
                <th className={`${th} text-right`} data-tip={TIP.safetyStock}>Safety</th>
                <th className={`${th} text-right`} data-tip={TIP.minMax}>Min</th>
                <th className={`${th} text-right`} data-tip={TIP.reorder}>Reorder</th>
                <th className={`${th} text-right`} data-tip={TIP.minMax}>Max</th>
                <th className={`${th} text-right`}>On hand</th>
                <th className={`${th} text-right`} data-tip={TIP.cover}>Cover</th>
                <th className={th}>Status</th>
              </tr>
            </thead>
            <tbody className="tnum">
              {rows.map(({ st, m }) => (
                <tr key={st.id} className="cursor-pointer border-t border-slate-100 hover:bg-slate-50" onClick={() => select({ kind: 'store', id: st.id, state: k })}>
                  <td className="px-2 py-1 font-medium text-slate-800">{st.kind === 'supermarket' ? 'コ' : '△'} {st.name}</td>
                  <td className="whitespace-nowrap px-2 py-1 text-slate-500">{title(st.fromId)} → {title(st.toId)}</td>
                  <td className="px-2 py-1 text-right">{fmtNum(m.dailyDemand, 2)}</td>
                  <td className="px-2 py-1 text-right">{fmtDays(m.replenLeadDays)}{m.replenAuto ? '*' : ''}</td>
                  <td className="px-2 py-1 text-right">{fmtUnits(m.cycleStock)}</td>
                  <td className="px-2 py-1 text-right">{fmtUnits(m.safetyStock)}</td>
                  <td className="px-2 py-1 text-right">{fmtUnits(m.min)}</td>
                  <td className="px-2 py-1 text-right">{fmtUnits(m.reorder)}</td>
                  <td className="px-2 py-1 text-right">{fmtUnits(m.max)}</td>
                  <td className="px-2 py-1 text-right font-semibold">{fmtUnits(m.onHand)}</td>
                  <td className="px-2 py-1 text-right font-semibold">{fmtDays(m.coverDays)}</td>
                  <td className="px-2 py-1">
                    {m.status === 'starvation' ? <Badge tone="red" tip={TIP.starvation}>⚠️ Starvation Risk</Badge> : m.status === 'excess' ? <Badge tone="amber" tip={TIP.excess}>⚠️ Excess WIP</Badge> : m.status === 'idle' ? <Badge>idle</Badge> : <Badge tone="green">Healthy</Badge>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-1 text-[10.5px] text-slate-400">* auto — replenishment lead time follows the upstream stream&apos;s live execution lead time.</p>
        </div>
      )}
    </div>
  );
}
