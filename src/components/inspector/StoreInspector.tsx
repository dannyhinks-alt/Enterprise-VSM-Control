import type { StateKey, Store } from '../../engine/types';
import { useMacro } from '../../state/MacroContext';
import { removeStore, updateStore } from '../../engine/ops';
import { EXCESS_FACTOR } from '../../engine/storeEngine';
import { TIP } from '../../content/tips';
import { fmtDays, fmtNum, fmtUnits } from '../../utils/formatters';
import { NumField, Section, SelectField, Stat, TextField } from '../ui/Fields';

export function StoreInspector({ id, k }: { id: string; k: StateKey }) {
  const { project, analysis, commit, select } = useMacro();
  const s = project[k];
  const st = s.stores.find((x) => x.id === id)!;
  const m = analysis[k].stores[id];
  const from = s.nodes.find((n) => n.id === st.fromId);
  const to = s.nodes.find((n) => n.id === st.toId);
  const set = (patch: Partial<Store>, f: string) => commit(k, (x) => updateStore(x, id, patch), `store:${id}:${f}`);
  const tone = m.status === 'starvation' ? 'red' : m.status === 'excess' ? 'amber' : 'green';

  return (
    <>
      <div className="px-4 pb-2 pt-3">
        <div className="text-[15px] font-semibold text-slate-900">{st.kind === 'supermarket' ? 'コ ' : '△ '}{st.name}</div>
        <div className="text-[11.5px] text-slate-500">{from?.title ?? '?'} → {to?.title ?? '?'}</div>
      </div>
      <div className={`mx-4 mb-3 rounded-lg px-3 py-2 text-[12px] ${tone === 'red' ? 'bg-red-50 text-red-800' : tone === 'amber' ? 'bg-amber-50 text-amber-900' : 'bg-emerald-50 text-emerald-800'}`} data-testid="store-status" data-tip={m.status === 'starvation' ? TIP.starvation : m.status === 'excess' ? TIP.excess : TIP.store}>
        <b>{m.status === 'starvation' ? '⚠️ Starvation Risk' : m.status === 'excess' ? '⚠️ Excess WIP' : m.status === 'idle' ? 'Idle — no demand' : '✓ Healthy — decoupling the link'}</b>
        {m.reasons.map((r) => (
          <div key={r} className="text-[11px]">{r}</div>
        ))}
      </div>

      <Section title="Sizing (live)">
        <div className="grid grid-cols-2 gap-1.5">
          <Stat label="Consumption" value={`${fmtNum(m.dailyDemand, 2)} /day`} tip="Downstream daily demand × qty per." />
          <Stat label="Live days of cover" value={fmtDays(m.coverDays)} tip={TIP.cover} tone={tone} />
          <Stat label="Cycle stock" value={fmtUnits(m.cycleStock)} tip={TIP.cycleStock} />
          <Stat label="Safety / variability" value={`${fmtUnits(m.safetyStock)} (${fmtDays(m.safetyBufferDays)})`} tip={TIP.safetyStock} />
          <Stat label="Recommended min" value={fmtUnits(m.min)} tip={TIP.minMax} />
          <Stat label="Recommended max" value={`${fmtUnits(m.max)} (${fmtDays(m.targetMaxDays)})`} tip={TIP.minMax} />
          <Stat label="Reorder trigger" value={fmtUnits(m.reorder)} tip={TIP.reorder} />
          <Stat label="CONWIP trolley draw" value={fmtUnits(m.conwipDraw)} tip="Units a full CONWIP trolley release pulls from this store." tone={m.conwipDraw > m.onHand ? 'red' : undefined} />
          <Stat label="Replenishment LT" value={`${fmtDays(m.replenLeadDays)}${m.replenAuto ? ' (auto)' : ''}`} tip={TIP.replenLead} />
          <Stat label="Excess threshold" value={fmtDays(EXCESS_FACTOR * m.targetMaxDays)} tip={TIP.excess} />
        </div>
      </Section>

      <Section title="Parameters">
        <div className="grid grid-cols-2 gap-2.5">
          <div className="col-span-2">
            <TextField label="Name" value={st.name} onChange={(v) => set({ name: v }, 'name')} />
          </div>
          <SelectField label="Symbol" value={st.kind} options={[{ value: 'supermarket', label: 'Supermarket (コ)' }, { value: 'store', label: 'Store (△)' }]} onChange={(v) => set({ kind: v }, 'kind')} />
          <NumField label="Units on hand" value={st.onHand} onChange={(v) => set({ onHand: v }, 'onhand')} tip={TIP.cover} testId="field-onhand" />
          <NumField label="Qty per downstream unit" step={0.5} value={st.qtyPer} onChange={(v) => set({ qtyPer: v }, 'qty')} tip="Bill-of-materials quantity: upstream units consumed per downstream unit." />
          <NumField label="Lot size" suffix="0 = 1 day" value={st.lotSize} onChange={(v) => set({ lotSize: v }, 'lot')} tip={TIP.cycleStock} />
          <NumField label="Safety buffer" suffix="d" step={0.5} value={st.safetyDays} onChange={(v) => set({ safetyDays: v }, 'safety')} tip={TIP.safetyStock} />
          <NumField label="Demand CV" step={0.05} value={st.demandCv} onChange={(v) => set({ demandCv: Math.min(2, v) }, 'cv')} tip="Coefficient of variation of daily demand (σ ÷ mean)." />
          <NumField label="Service z" step={0.05} value={st.serviceZ} onChange={(v) => set({ serviceZ: Math.min(4, v) }, 'z')} tip="1.28 ≈ 90%, 1.65 ≈ 95%, 2.33 ≈ 99% service level." />
          <div className="col-span-2 rounded-lg border border-slate-100 p-2">
            <label className="flex items-center gap-2 text-[12px] font-medium text-slate-700" data-tip={TIP.replenLead}>
              <input type="checkbox" className="h-4 w-4" checked={st.replenLeadDays === null} onChange={(e) => set({ replenLeadDays: e.target.checked ? null : +m.replenLeadDays.toFixed(2) }, 'auto')} />
              Auto replenishment LT (follow upstream stream live)
            </label>
            {st.replenLeadDays !== null && (
              <div className="mt-2">
                <NumField label="Manual replenishment LT" suffix="d" step={0.5} value={st.replenLeadDays} onChange={(v) => set({ replenLeadDays: v }, 'lt')} />
              </div>
            )}
          </div>
        </div>
      </Section>
      <div className="px-4 pb-5 pt-2">
        <button type="button" onClick={() => (commit(k, (x) => removeStore(x, id)), select(null))} className="touch-target h-9 w-full rounded-lg border border-red-200 text-[12.5px] font-semibold text-red-700 hover:bg-red-50">
          Remove store (link becomes push)
        </button>
      </div>
    </>
  );
}
