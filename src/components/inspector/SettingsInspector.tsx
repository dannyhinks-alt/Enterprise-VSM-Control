import type { StateKey } from '../../engine/types';
import { useMacro } from '../../state/MacroContext';
import { updateState } from '../../engine/ops';
import { NumField, Section, TextField } from '../ui/Fields';

export function SettingsInspector({ k }: { k: StateKey }) {
  const { project, commit } = useMacro();
  const s = project[k];
  return (
    <>
      <div className="px-4 py-3 text-[15px] font-semibold text-slate-900">Map settings</div>
      <Section title="Macro clock">
        <div className="grid grid-cols-1 gap-2.5">
          <TextField label="Map title" value={s.title} onChange={(v) => commit(k, (x) => updateState(x, { title: v }), 'title')} />
          <NumField label="Working days per year" value={s.workingDaysPerYear} min={1} onChange={(v) => commit(k, (x) => updateState(x, { workingDaysPerYear: v }), 'wd')} tip="Converts annual demand into daily demand for every store, trolley loop and cell." />
          <NumField label="Available hours per day" value={s.hoursPerDay} min={0.1} step={0.5} onChange={(v) => commit(k, (x) => updateState(x, { hoursPerDay: v }), 'hpd')} tip="Converts VA touch hours into days for PCE and critical WIP." />
        </div>
      </Section>
    </>
  );
}
