import type { StateKey } from '../../engine/types';
import { useMacro } from '../../state/MacroContext';
import { addPolca, removeCell, removeConwip, removePolca, updateCell, updateConwip, updatePolca } from '../../engine/ops';
import { uid } from '../../engine/math';
import { TIP } from '../../content/tips';
import { fmtDays, fmtHours, fmtNum, fmtPct } from '../../utils/formatters';
import { NumField, Section, SelectField, Stat, Stepper, TextField } from '../ui/Fields';

const del = 'touch-target h-9 w-full rounded-lg border border-red-200 text-[12.5px] font-semibold text-red-700 hover:bg-red-50';
const Title = ({ t, sub }: { t: string; sub?: string }) => (
  <div className="px-4 pb-2 pt-3">
    <div className="text-[15px] font-semibold text-slate-900">{t}</div>
    {sub && <div className="text-[11.5px] text-slate-500">{sub}</div>}
  </div>
);

export function ConwipInspector({ id, k }: { id: string; k: StateKey }) {
  const { project, analysis, commit, select } = useMacro();
  const s = project[k];
  const c = s.conwip.find((x) => x.id === id)!;
  const m = analysis[k].conwip[id];
  const node = s.nodes.find((n) => n.id === c.nodeId);
  const set = (patch: Partial<typeof c>, f: string) => commit(k, (x) => updateConwip(x, id, patch), `cw:${id}:${f}`);
  const bad = m.status === 'below-critical' || m.status === 'store-starved';
  return (
    <>
      <Title t={c.name} sub={`Wraps ${node?.title ?? '?'}`} />
      <div className="grid grid-cols-2 gap-1.5 px-4 pb-3">
        <Stat label="WIP cap" value={`${fmtNum(m.wipCap, 1)} units`} tip={TIP.trolleys} />
        <Stat label="Controlled exec LT" value={fmtDays(m.controlledLeadDays)} tip={TIP.controlledLead} tone="green" />
        <Stat label="Daily demand" value={`${fmtNum(m.dailyDemand, 2)} /d`} tip={TIP.demand} />
        <Stat label="Critical WIP W₀" value={fmtNum(m.criticalWip, 2)} tip={TIP.criticalWip} tone={m.status === 'below-critical' ? 'red' : undefined} />
      </div>
      {bad && <div className="mx-4 mb-3 rounded-lg bg-red-50 px-3 py-2 text-[11.5px] text-red-800">{m.reasons.join(' ')}</div>}
      <Section title="Loop parameters">
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2"><TextField label="Loop name" value={c.name} onChange={(v) => set({ name: v }, 'name')} /></div>
          <Stepper label="Trolley count (WIP cap)" value={c.trolleys} min={0} onChange={(v) => set({ trolleys: v }, 'trolleys')} tip={TIP.trolleys} testId="conwip-trolleys" />
          <NumField label="Units per trolley" value={c.unitsPerTrolley} step={1} onChange={(v) => set({ unitsPerTrolley: v }, 'upt')} tip={TIP.unitsPerTrolley} />
          <div className="col-span-2">
            <SelectField
              label="Releases material from store"
              value={c.feedStoreId ?? ''}
              options={[{ value: '', label: '— none —' }, ...s.stores.map((st) => ({ value: st.id, label: st.name }))]}
              onChange={(v) => set({ feedStoreId: v || null }, 'feed')}
              tip="When a trolley returns, it is refilled from this store; a release larger than its stock flags Starvation Risk."
            />
          </div>
        </div>
        <p className="mt-2 text-[11px] leading-snug text-slate-500">Little&apos;s Law: lead time = WIP ÷ throughput. Every extra trolley adds {fmtDays(m.dailyDemand > 0 ? c.unitsPerTrolley / m.dailyDemand : 0)} of lead time.</p>
      </Section>
      <div className="px-4 pb-5 pt-2"><button type="button" className={del} onClick={() => (commit(k, (x) => removeConwip(x, id)), select(null))}>Remove CONWIP loop</button></div>
    </>
  );
}

export function PolcaInspector({ id, k }: { id: string; k: StateKey }) {
  const { project, analysis, commit, select } = useMacro();
  const s = project[k];
  const p = s.polca.find((x) => x.id === id)!;
  const m = analysis[k].polca.find((x) => x.id === id)!;
  const opts = s.cells.map((c) => ({ value: c.id, label: c.name }));
  const set = (patch: Partial<typeof p>, f: string) => commit(k, (x) => updatePolca(x, id, patch), `pl:${id}:${f}`);
  const tone = m.status === 'overload' ? 'red' : m.status === 'caution' ? 'amber' : 'green';
  return (
    <>
      <Title t={`POLCA ${m.nameA} ↔ ${m.nameB}`} sub="Tactical card loop between paired cells" />
      <div className="grid grid-cols-2 gap-1.5 px-4 pb-3">
        <Stat label="Aggregate load" value={fmtPct(m.aggregateLoadPct)} tip="Higher of the two cells' total load across all routed streams. > 85% amber, > 100% red." tone={tone} />
        <Stat label="Recommended cards" value={String(m.recommendedCards)} tip={TIP.recommendedCards} />
        <Stat label="Deck" value={m.deck === 'tight' ? 'Too tight ⚠️' : m.deck === 'loose' ? 'Loose (excess WIP)' : 'Well sized'} tip={TIP.cards} tone={m.deck === 'tight' ? 'amber' : undefined} />
      </div>
      <Section title="Loop parameters">
        <div className="grid grid-cols-2 gap-3">
          <SelectField label="Cell A (upstream)" value={p.cellA} options={opts} onChange={(v) => set({ cellA: v }, 'a')} />
          <SelectField label="Cell B (downstream)" value={p.cellB} options={opts} onChange={(v) => set({ cellB: v }, 'b')} />
          <Stepper label="Card deck size" value={p.cards} min={0} onChange={(v) => set({ cards: v }, 'cards')} tip={TIP.cards} testId="polca-cards" />
        </div>
      </Section>
      <div className="px-4 pb-5 pt-2"><button type="button" className={del} onClick={() => (commit(k, (x) => removePolca(x, id)), select(null))}>Remove POLCA loop</button></div>
    </>
  );
}

export function CellInspector({ id, k }: { id: string; k: StateKey }) {
  const { project, analysis, commit, select } = useMacro();
  const s = project[k];
  const c = s.cells.find((x) => x.id === id)!;
  const m = analysis[k].cells[id];
  const partner = s.cells.find((x) => x.id !== id && !s.polca.some((p) => (p.cellA === id && p.cellB === x.id) || (p.cellB === id && p.cellA === x.id)));
  const tone = m.status === 'overload' ? 'red' : m.status === 'caution' ? 'amber' : 'green';
  return (
    <>
      <Title t={c.name} sub="Shared multi-route cell / monument" />
      <div className="grid grid-cols-2 gap-1.5 px-4 pb-3">
        <Stat label="Aggregate load" value={fmtPct(m.utilPct)} tip={TIP.cell} tone={tone} />
        <Stat label="Load hours / day" value={`${fmtHours(m.loadHours)} of ${fmtHours(m.hoursPerDay)}`} tip="Σ demand × run hours + changeover hours, per day." />
        <Stat label="Congestion fed back" value={m.congestionDays > 0.005 ? `+${fmtDays(m.congestionDays)}` : 'none'} tip={TIP.congestion} tone={m.congestionDays > 0.05 ? 'red' : undefined} />
        <Stat label="Jobs / day" value={fmtNum(m.jobsPerDay, 2)} tip="Batches arriving per day across all routed streams." />
      </div>
      <Section title="Load by stream">
        <ul className="space-y-1 text-[11.5px]">
          {m.contributors.map((x) => (
            <li key={x.nodeId} className="flex justify-between gap-2">
              <span className="truncate text-slate-700">{x.title}</span>
              <span className="tnum shrink-0 text-slate-500">{fmtHours(x.runHours)} run + {fmtHours(x.coHours)} C/O</span>
            </li>
          ))}
          {m.contributors.length === 0 && <li className="text-slate-400">No streams routed yet — tick this cell under a stream&apos;s routings.</li>}
        </ul>
      </Section>
      <Section title="Parameters">
        <div className="grid grid-cols-2 gap-2.5">
          <div className="col-span-2"><TextField label="Cell name" value={c.name} onChange={(v) => commit(k, (x) => updateCell(x, id, { name: v }), `cell:${id}:name`)} /></div>
          <NumField label="Available hours / day" step={0.5} min={0.1} value={c.hoursPerDay} onChange={(v) => commit(k, (x) => updateCell(x, id, { hoursPerDay: v }), `cell:${id}:hpd`)} tip="Add a shift here to relieve an overloaded monument." testId="field-cell-hours" />
        </div>
        {partner && (
          <button
            type="button"
            className="touch-target mt-3 h-9 w-full rounded-lg border border-pink-200 text-[12px] font-semibold text-pink-700 hover:bg-pink-50"
            data-tip={TIP.polca}
            onClick={() => {
              const pid = uid('pl');
              commit(k, (x) => addPolca(x, id, partner.id, pid).state);
              select({ kind: 'polca', id: pid, state: k });
            }}
          >
            + POLCA loop with {partner.name}
          </button>
        )}
      </Section>
      <div className="px-4 pb-5 pt-2"><button type="button" className={del} onClick={() => (commit(k, (x) => removeCell(x, id)), select(null))}>Delete cell</button></div>
    </>
  );
}
