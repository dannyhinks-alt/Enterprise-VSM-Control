import { useMacro } from '../../state/MacroContext';
import { macroDelta, type DeltaRow } from '../../engine/deltaEngine';
import { fmtDays, fmtDaysLong, fmtNum, fmtPct, fmtUnits } from '../../utils/formatters';

const fmt = (v: number, u: DeltaRow['unit']) => (u === 'days' ? fmtDays(v) : u === 'pct' ? fmtPct(v, 1) : u === 'units' ? fmtUnits(v) : fmtNum(v, 0));

export function ExecutiveSummary() {
  const { project, analysis } = useMacro();
  const d = macroDelta(analysis.current, analysis.future, project.current, project.future);
  const wd = project.current.workingDaysPerYear;
  const crit = d.rows.find((r) => r.key === 'crit')!;
  return (
    <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
      <div>
        <h3 className="mb-1 text-[13px] font-semibold text-slate-900">Executive Macro Delta &amp; Benefit Summary</h3>
        <p className="mb-2 text-[12px] text-slate-600">
          Moving to the Future State cuts the longest critical path from <b>{fmtDaysLong(crit.current, wd)}</b> to <b>{fmtDaysLong(crit.future, wd)}</b>
          {crit.benefitPct > 0 ? ` (−${fmtPct(crit.benefitPct)})` : ''}, with {analysis.future.totals.red} red and {analysis.future.totals.amber} amber conflicts remaining.
        </p>
        <table className="w-full text-[12px]">
          <thead className="text-left text-[11px] text-slate-500">
            <tr><th className="py-1 font-medium">Metric</th><th className="py-1 text-right font-medium">Current</th><th className="py-1 text-right font-medium">Future</th><th className="py-1 text-right font-medium">Benefit</th></tr>
          </thead>
          <tbody className="tnum">
            {d.rows.map((r) => (
              <tr key={r.key} className="border-t border-slate-100">
                <td className="py-1 pr-2 text-slate-700">{r.label}</td>
                <td className="py-1 text-right">{fmt(r.current, r.unit)}</td>
                <td className="py-1 text-right font-semibold">{fmt(r.future, r.unit)}</td>
                <td className={`py-1 text-right font-semibold ${r.benefitPct > 0.5 ? 'text-emerald-700' : r.benefitPct < -0.5 ? 'text-red-700' : 'text-slate-400'}`}>
                  {Math.abs(r.benefitPct) < 0.5 ? '—' : `${r.benefitPct > 0 ? '▲' : '▼'} ${fmtPct(Math.abs(r.benefitPct))}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div>
        <h3 className="mb-2 text-[13px] font-semibold text-slate-900">End items: critical path vs decoupled execution</h3>
        <table className="w-full text-[12px]">
          <thead className="text-left text-[11px] text-slate-500">
            <tr><th className="py-1 font-medium">End item</th><th className="py-1 text-right font-medium">Critical (C → F)</th><th className="py-1 text-right font-medium">Decoupled (C → F)</th></tr>
          </thead>
          <tbody className="tnum">
            {d.terminals.map((t) => (
              <tr key={t.nodeId} className="border-t border-slate-100">
                <td className="py-1 pr-2 text-slate-700">{t.title}</td>
                <td className="py-1 text-right">{fmtDays(t.critCurrent)} → <b>{fmtDays(t.critFuture)}</b></td>
                <td className="py-1 text-right text-emerald-700">{fmtDays(t.decCurrent)} → <b>{fmtDays(t.decFuture)}</b></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-[11px] text-slate-500">Decoupled execution is what the customer waits once supermarkets (コ) hold stock; critical path is the make-from-scratch worst case.</p>
      </div>
    </div>
  );
}
