import type { MacroNode, StateKey, Tier } from '../../engine/types';
import { TIER_LABEL, TIER_ORDER } from '../../engine/types';
import { useMacro } from '../../state/MacroContext';
import { refreshStream } from '../../state/streamActions';
import { moveNode, removeNode, updateNode } from '../../engine/ops';
import { TIP } from '../../content/tips';
import { fmtDays, fmtDaysLong, fmtPct } from '../../utils/formatters';
import { NumField, Section, SelectField, Stat, TextField } from '../ui/Fields';
import { StepBreakdown } from './StepBreakdown';
import { NodeLinks } from './NodeLinks';

const nudge = 'touch-target h-8 w-8 rounded-md border border-slate-200 bg-white text-[13px] text-slate-600 hover:bg-slate-50';

export function NodeInspector({ id, k }: { id: string; k: StateKey }) {
  const store = useMacro();
  const { project, analysis, commit, select } = store;
  const s = project[k];
  const n = s.nodes.find((x) => x.id === id)!;
  const m = analysis[k].nodes[id];
  const set = (patch: Partial<MacroNode>, field: string) => commit(k, (x) => updateNode(x, id, patch), `node:${id}:${field}`);

  return (
    <>
      <div className="px-4 pb-2 pt-3">
        <div className="text-[15px] font-semibold leading-snug text-slate-900">{n.title}</div>
        <div className="text-[11.5px] text-slate-500">{TIER_LABEL[n.tier]} · {n.owner}</div>
      </div>
      <div className="grid grid-cols-2 gap-1.5 px-4 pb-3">
        <Stat label="Total lead time" value={fmtDaysLong(m.effTotalDays, s.workingDaysPerYear)} tip={TIP.totalLead} />
        <Stat label="Exec lead time" value={fmtDays(m.effExecDays)} tip={m.conwipId ? TIP.controlledLead : TIP.execLead} />
        <Stat label="Critical path to here" value={fmtDays(m.pathTotalDays)} tip={TIP.ladderCritical} />
        <Stat label="Decoupled path" value={fmtDays(m.pathDecoupledDays)} tip={TIP.ladderDecoupled} tone="green" />
        <Stat label="PCE" value={fmtPct(m.pcePct, 1)} tip={TIP.pce} />
        <Stat label="Cell congestion" value={m.congestionDays > 0.005 ? `+${fmtDays(m.congestionDays)}` : 'none'} tip={TIP.congestion} tone={m.congestionDays > 0.05 ? 'red' : undefined} />
      </div>

      {n.source && (
        <Section title="Rolled up from Lean-VSM">
          <div className="mb-2 rounded-lg bg-violet-50 px-2.5 py-2 text-[11.5px] text-violet-800" data-tip={TIP.sourceBadge}>
            <b>{n.source.fileName}</b> · {n.source.stepCount} steps rolled up · {n.source.map} map
            <div className="text-[10.5px] text-violet-600">Imported {n.source.importedAt ? new Date(n.source.importedAt).toLocaleString('en-GB') : '—'}</div>
          </div>
          <button
            type="button"
            data-testid="btn-refresh-vsm"
            onClick={() => refreshStream(store, id)}
            className="touch-target mb-2 h-9 w-full rounded-lg bg-violet-600 text-[12.5px] font-semibold text-white hover:bg-violet-700"
          >
            ⟳ Re-Import / Refresh .vsm.json
          </button>
          <StepBreakdown source={n.source} />
        </Section>
      )}

      <Section title="Identity">
        <div className="grid grid-cols-2 gap-2.5">
          <div className="col-span-2">
            <TextField label="Stream title" value={n.title} onChange={(v) => set({ title: v }, 'title')} />
          </div>
          <SelectField<Tier> label="Tier / feeder role" value={n.tier} options={TIER_ORDER.map((t) => ({ value: t, label: TIER_LABEL[t] }))} onChange={(v) => set({ tier: v }, 'tier')} />
          <TextField label="Owning function" value={n.owner} onChange={(v) => set({ owner: v }, 'owner')} tip="Drives the Cross-Functional Swimlanes drawer." />
          <div className="col-span-2">
            <TextField label="Role label" value={n.role} onChange={(v) => set({ role: v }, 'role')} />
          </div>
        </div>
      </Section>

      <Section title={n.source ? 'Rolled-up KPIs (refresh overwrites)' : 'Macro KPIs'}>
        <div className="grid grid-cols-2 gap-2.5">
          <NumField label="Annual demand" value={n.annualDemand} onChange={(v) => set({ annualDemand: v }, 'demand')} tip={TIP.demand} testId="field-demand" />
          <NumField label="Total lead time" suffix="d" step={0.1} value={n.totalLeadDays} onChange={(v) => set({ totalLeadDays: v }, 'lt')} tip={TIP.totalLead} />
          <NumField label="Exec lead time" suffix="d" step={0.1} value={n.execLeadDays} onChange={(v) => set({ execLeadDays: v }, 'exec')} tip={TIP.execLead} />
          <NumField label="VA touch time" suffix="h" step={0.1} value={n.vaHours} onChange={(v) => set({ vaHours: v }, 'va')} tip={TIP.va} />
          <NumField label="RTY" suffix="%" step={0.5} value={n.rtyPct} onChange={(v) => set({ rtyPct: Math.min(100, v) }, 'rty')} tip={TIP.rty} />
          <NumField label="Bottleneck util" suffix="%" value={n.bottleneckUtilPct} onChange={(v) => set({ bottleneckUtilPct: v }, 'bnu')} tip={TIP.bottleneck} />
          <div className="col-span-2">
            <TextField label="Bottleneck step" value={n.bottleneckName} onChange={(v) => set({ bottleneckName: v }, 'bn')} />
          </div>
        </div>
      </Section>

      <NodeLinks id={id} k={k} />

      <Section title="Position on canvas">
        <div className="flex items-center gap-1.5">
          <button type="button" className={nudge} aria-label="Move left" onClick={() => commit(k, (x) => moveNode(x, id, n.col - 1, n.row))}>◀</button>
          <button type="button" className={nudge} aria-label="Move right" onClick={() => commit(k, (x) => moveNode(x, id, n.col + 1, n.row))}>▶</button>
          <button type="button" className={nudge} aria-label="Move up" onClick={() => commit(k, (x) => moveNode(x, id, n.col, n.row - 1))}>▲</button>
          <button type="button" className={nudge} aria-label="Move down" onClick={() => commit(k, (x) => moveNode(x, id, n.col, n.row + 1))}>▼</button>
          <span className="tnum ml-1 text-[11.5px] text-slate-500">column {n.col + 1}, row {n.row + 1}</span>
        </div>
      </Section>

      <div className="px-4 pb-5 pt-2">
        <button
          type="button"
          onClick={() => {
            commit(k, (x) => removeNode(x, id));
            select(null);
          }}
          className="touch-target h-9 w-full rounded-lg border border-red-200 text-[12.5px] font-semibold text-red-700 hover:bg-red-50"
        >
          Delete stream from {k === 'current' ? 'Current' : 'Future'} State
        </button>
      </div>
    </>
  );
}
