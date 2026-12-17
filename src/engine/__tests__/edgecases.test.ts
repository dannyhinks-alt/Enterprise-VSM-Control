import { describe, expect, it } from 'vitest';
import { analyseMacro, type MacroAnalysis } from '../macroEngine';
import { flagshipCurrent, flagshipFuture, blankState } from '../flagship';
import { rollupMap } from '../vsmRollup';
import { parseMacroProject } from '../persistence';
import type { MacroState } from '../types';
import { lvStep } from './fixtures';

/** Recursively assert no NaN / Infinity anywhere in an analysis. */
function assertFinite(v: unknown, path = 'root'): void {
  if (typeof v === 'number') {
    expect(Number.isFinite(v), `${path} = ${v}`).toBe(true);
  } else if (Array.isArray(v)) v.forEach((x, i) => assertFinite(x, `${path}[${i}]`));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) assertFinite(x, `${path}.${k}`);
}

const zeroDemand = (s: MacroState): MacroState => ({ ...s, nodes: s.nodes.map((n) => ({ ...n, annualDemand: 0 })) });

describe('edge-case NaN sweeps', () => {
  const cases: [string, MacroState][] = [
    ['flagship current', flagshipCurrent()],
    ['flagship future', flagshipFuture()],
    ['blank', blankState()],
    ['zero demand everywhere', zeroDemand(flagshipFuture())],
    ['zero hours per day / working days', { ...flagshipFuture(), hoursPerDay: 0, workingDaysPerYear: 0 }],
    ['zero-capacity cells', { ...flagshipCurrent(), cells: flagshipCurrent().cells.map((c) => ({ ...c, hoursPerDay: 0 })) }],
    ['NaN-poisoned fields', { ...flagshipFuture(), nodes: flagshipFuture().nodes.map((n) => ({ ...n, totalLeadDays: NaN, vaHours: Number.POSITIVE_INFINITY, annualDemand: NaN })) }],
    ['self-loop + cycle', { ...flagshipFuture(), nodes: flagshipFuture().nodes.map((n) => ({ ...n, feedsInto: [...n.feedsInto, n.id, 'n_child'] })) }],
  ];
  for (const [name, state] of cases) {
    it(`never yields NaN / Infinity: ${name}`, () => {
      let a: MacroAnalysis | undefined;
      expect(() => (a = analyseMacro(state))).not.toThrow();
      assertFinite(a);
    });
  }

  it('roll-up of an empty / zero-demand / garbage map is finite', () => {
    assertFinite(rollupMap({ customer: {}, steps: [] }));
    assertFinite(rollupMap({ customer: { dailyDemand: 0 }, steps: [lvStep(0), lvStep(1)] }));
    assertFinite(rollupMap({ customer: { dailyDemand: 5, shifts: 0, hoursPerShift: -3 }, steps: [lvStep(0, { vaTime: { value: NaN, unit: 'hr' }, ftes: 0, uptime: 0, batchSize: 0 })] }));
  });

  it('parser coerces hostile numeric fields into finite values', () => {
    const p = parseMacroProject({ current: { nodes: [{ id: 'a', annualDemand: 'abc', totalLeadDays: -5, col: NaN }], stores: [{ onHand: null }] } })!;
    assertFinite(p);
    assertFinite(analyseMacro(p.current));
  });
});
