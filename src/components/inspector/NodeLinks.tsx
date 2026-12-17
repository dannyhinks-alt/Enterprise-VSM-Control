import type { StateKey } from '../../engine/types';
import { useMacro } from '../../state/MacroContext';
import { addConwip, addStore, setRouting, toggleLink } from '../../engine/ops';
import { uid } from '../../engine/math';
import { TIP } from '../../content/tips';
import { fmtDays } from '../../utils/formatters';
import { Section } from '../ui/Fields';
import { Badge } from '../ui/Badge';

const small = 'touch-target h-7 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-50';
const num = 'tnum h-7 w-full rounded border border-slate-200 px-1 text-[11.5px]';

/** Feeds-into links, stores on each link, CONWIP loop and shared-cell routings for one macro stream. */
export function NodeLinks({ id, k }: { id: string; k: StateKey }) {
  const { project, analysis, commit, select } = useMacro();
  const s = project[k];
  const a = analysis[k];
  const n = s.nodes.find((x) => x.id === id)!;
  const others = s.nodes.filter((x) => x.id !== id);
  const loop = s.conwip.find((c) => c.nodeId === id);

  return (
    <>
      <Section title="Feeds into (downstream streams)">
        {others.length === 0 && <p className="text-[11.5px] text-slate-400">No other streams yet.</p>}
        <ul className="space-y-1.5">
          {others.map((o) => {
            const linked = n.feedsInto.includes(o.id);
            const st = s.stores.find((x) => x.fromId === id && x.toId === o.id);
            const sm = st ? a.stores[st.id] : undefined;
            return (
              <li key={o.id} className="flex items-center gap-2">
                <label className="flex min-w-0 flex-1 items-center gap-2 text-[12px] text-slate-700">
                  <input type="checkbox" className="h-4 w-4 shrink-0" checked={linked} onChange={() => commit(k, (x) => toggleLink(x, id, o.id))} />
                  <span className="truncate">{o.title}</span>
                </label>
                {linked &&
                  (st && sm ? (
                    <button type="button" className={small} data-tip={TIP.store} onClick={() => select({ kind: 'store', id: st.id, state: k })}>
                      コ {sm.status === 'starvation' ? '⚠️' : sm.status === 'excess' ? '⚠️' : fmtDays(sm.coverDays)}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={small}
                      data-tip="Insert a Store / Supermarket (コ) on this link to decouple the downstream stream."
                      onClick={() => {
                        const sid = uid('store');
                        commit(k, (x) => addStore(x, id, o.id, sid).state);
                        select({ kind: 'store', id: sid, state: k });
                      }}
                    >
                      + コ Store
                    </button>
                  ))}
              </li>
            );
          })}
        </ul>
      </Section>

      <Section title="Strategic CONWIP loop">
        {loop ? (
          <button type="button" className={`${small} w-full`} onClick={() => select({ kind: 'conwip', id: loop.id, state: k })}>
            Edit {loop.name} ({loop.trolleys} × {loop.unitsPerTrolley}) <Badge tone="cyan">{fmtDays(a.conwip[loop.id]?.controlledLeadDays ?? 0)}</Badge>
          </button>
        ) : (
          <button
            type="button"
            className={`${small} w-full`}
            data-tip={TIP.conwip}
            onClick={() => {
              const cid = uid('cw');
              commit(k, (x) => addConwip(x, id, cid).state);
              select({ kind: 'conwip', id: cid, state: k });
            }}
          >
            + Wrap this stream in a CONWIP trolley loop
          </button>
        )}
      </Section>

      <Section title="Shared-cell routings">
        {s.cells.length === 0 && <p className="text-[11.5px] text-slate-400">No shared cells — add one from + Add ▾.</p>}
        <div className="space-y-2">
          {s.cells.map((c) => {
            const r = n.routings.find((x) => x.cellId === c.id);
            const upd = (patch: Partial<{ hoursPerUnit: number; changeoverHours: number; batchSize: number }>) =>
              r && commit(k, (x) => setRouting(x, id, c.id, { hoursPerUnit: r.hoursPerUnit, changeoverHours: r.changeoverHours, batchSize: r.batchSize, ...patch }), `route:${id}:${c.id}`);
            return (
              <div key={c.id} className="rounded-lg border border-slate-100 p-2">
                <label className="flex items-center gap-2 text-[12px] font-medium text-slate-700" data-tip={TIP.cell}>
                  <input
                    type="checkbox"
                    className="h-4 w-4"
                    checked={!!r}
                    onChange={() => commit(k, (x) => setRouting(x, id, c.id, r ? null : { hoursPerUnit: 1, changeoverHours: 0.5, batchSize: 1 }))}
                  />
                  {c.name}
                  <span className="tnum ml-auto text-[10.5px] text-slate-400">{Math.round(a.cells[c.id]?.utilPct ?? 0)}% load</span>
                </label>
                {r && (
                  <div className="mt-1.5 grid grid-cols-3 gap-1.5 text-[10px] text-slate-500">
                    <label>Run h/unit<input type="number" min={0} step={0.1} className={num} value={r.hoursPerUnit} onChange={(e) => upd({ hoursPerUnit: Math.max(0, Number(e.target.value) || 0) })} /></label>
                    <label>C/O h<input type="number" min={0} step={0.1} className={num} value={r.changeoverHours} onChange={(e) => upd({ changeoverHours: Math.max(0, Number(e.target.value) || 0) })} /></label>
                    <label>Batch<input type="number" min={1} step={1} className={num} value={r.batchSize} onChange={(e) => upd({ batchSize: Math.max(1, Number(e.target.value) || 1) })} /></label>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Section>
    </>
  );
}
