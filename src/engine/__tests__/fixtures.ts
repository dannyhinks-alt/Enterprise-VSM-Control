/** Test fixtures: synthetic Lean-VSM `.vsm.json` exports of any length. */
import type { LvProject, LvStep } from '../leanVsmTypes';

export function lvStep(i: number, o: Partial<LvStep> = {}): LvStep {
  return {
    id: `s${i}`,
    name: `Step ${i + 1}`,
    owner: 'Cell',
    kind: 'shopfloor',
    vaTime: { value: 60, unit: 'sec' },
    nvaTime: { value: 30, unit: 'sec' },
    ftes: 1,
    pctCA: 99,
    changeover: { value: 0, unit: 'min' },
    uptime: 100,
    batchSize: 1,
    cadence: { value: 0, unit: 'days' },
    inbound: { kind: 'push', wip: 100, maxCap: 0, label: '' },
    ...o,
  };
}

/** A detailed stream of `n` steps; one deliberately slow bottleneck at index `bn`. */
export function lvProject(n: number, bn = 7, withFuture = true): LvProject {
  const steps = Array.from({ length: n }, (_, i) =>
    lvStep(i, i === bn ? { name: 'Heat Treat', vaTime: { value: 25, unit: 'min' }, ftes: 1 } : {}),
  );
  const map = {
    title: `Detailed Stream (${n} steps)`,
    mode: 'manufacturing' as const,
    customer: { name: 'Plant', dailyDemand: 20, shifts: 2, hoursPerShift: 8, breakMinutes: 30 },
    steps,
    finishedGoods: { kind: 'push' as const, wip: 40, maxCap: 0, label: 'FG' },
  };
  const future = withFuture
    ? {
        ...map,
        title: `Detailed Stream (${n} steps) — Future`,
        steps: steps.map((s, i) => ({ ...s, inbound: { kind: i === 10 ? ('supermarket' as const) : ('fifo' as const), wip: 10, maxCap: 10, label: '' } })),
      }
    : null;
  return { version: 1, current: map, future };
}
