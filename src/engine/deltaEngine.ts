/** Executive Macro Delta & Benefit Summary: Current vs Future, pure numbers. */
import type { MacroState } from './types';
import type { MacroAnalysis } from './macroEngine';
import { safeDiv } from './math';

export interface DeltaRow {
  key: string;
  label: string;
  unit: 'days' | 'pct' | 'units' | 'count';
  current: number;
  future: number;
  /** Positive = improvement, as a % of current (0 when current is 0). */
  benefitPct: number;
  lowerIsBetter: boolean;
}

export interface TerminalDelta {
  nodeId: string;
  title: string;
  critCurrent: number;
  critFuture: number;
  decCurrent: number;
  decFuture: number;
}

function row(key: string, label: string, unit: DeltaRow['unit'], current: number, future: number, lowerIsBetter = true): DeltaRow {
  const diff = lowerIsBetter ? current - future : future - current;
  return { key, label, unit, current, future, benefitPct: safeDiv(diff, Math.abs(current)) * 100, lowerIsBetter };
}

export function macroDelta(cur: MacroAnalysis, fut: MacroAnalysis, curState: MacroState, futState: MacroState): { rows: DeltaRow[]; terminals: TerminalDelta[] } {
  const ct = cur.totals;
  const ft = fut.totals;
  const rows = [
    row('crit', 'Longest critical-path lead time', 'days', ct.maxCriticalDays, ft.maxCriticalDays),
    row('dec', 'Longest decoupled execution lead time', 'days', ct.maxDecoupledDays, ft.maxDecoupledDays),
    row('pce', 'Average stream PCE', 'pct', ct.avgPcePct, ft.avgPcePct, false),
    row('store', 'Units held in stores / supermarkets', 'units', ct.storeUnits, ft.storeUnits),
    row('red', 'Red conflicts (starvation / overload)', 'count', ct.red, ft.red),
    row('amber', 'Amber conflicts (excess / caution)', 'count', ct.amber, ft.amber),
    row('cells', 'Overloaded shared cells', 'count', ct.overloadedCells, ft.overloadedCells),
    row('streams', 'Macro streams on the map', 'count', curState.nodes.length, futState.nodes.length, false),
  ];
  const terminals = cur.terminals.map((t) => {
    const f = fut.terminals.find((x) => x.nodeId === t.nodeId);
    return {
      nodeId: t.nodeId,
      title: t.title,
      critCurrent: t.criticalDays,
      critFuture: f?.criticalDays ?? 0,
      decCurrent: t.decoupledDays,
      decFuture: f?.decoupledDays ?? 0,
    };
  });
  return { rows, terminals };
}
