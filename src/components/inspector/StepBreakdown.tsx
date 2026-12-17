import type { SourceFile } from '../../engine/types';
import { fmtDays, fmtPct, fmtSeconds } from '../../utils/formatters';

/** Compact breakdown of the micro-steps a macro box rolled up (Inspector only — never on the canvas). */
export function StepBreakdown({ source }: { source: SourceFile }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-100">
      <table className="w-full text-[11px]" data-testid="step-breakdown">
        <thead className="bg-slate-50 text-left text-slate-500">
          <tr>
            <th className="px-2 py-1 font-medium">#</th>
            <th className="px-2 py-1 font-medium">Step</th>
            <th className="px-2 py-1 text-right font-medium">C/T</th>
            <th className="px-2 py-1 text-right font-medium">Queue</th>
            <th className="px-2 py-1 text-right font-medium">Util</th>
            <th className="px-2 py-1 text-right font-medium">FPY</th>
          </tr>
        </thead>
        <tbody className="tnum">
          {source.steps.map((s, i) => (
            <tr key={i} className={s.isBottleneck ? 'bg-red-50 font-semibold text-red-800' : 'text-slate-700'}>
              <td className="px-2 py-0.5 text-slate-400">{i + 1}</td>
              <td className="max-w-[120px] truncate px-2 py-0.5" title={`${s.name} · inbound ${s.inbound}`}>
                {s.name}
                {s.inbound !== 'push' && <span className="ml-1 text-[9.5px] text-violet-600">{s.inbound === 'supermarket' ? 'コ' : s.inbound}</span>}
              </td>
              <td className="px-2 py-0.5 text-right">{fmtSeconds(s.ctSec)}</td>
              <td className="px-2 py-0.5 text-right">{fmtDays(s.queueDays)}</td>
              <td className="px-2 py-0.5 text-right">{fmtPct(s.utilPct)}</td>
              <td className="px-2 py-0.5 text-right">{fmtPct(s.yieldPct, 1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
