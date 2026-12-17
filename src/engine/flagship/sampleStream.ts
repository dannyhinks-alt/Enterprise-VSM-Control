/**
 * A realistic 20-step Lean-VSM `.vsm.json` export (current + future maps),
 * offered under Templates so users can try the single-box roll-up instantly.
 */
import type { LvMap, LvProject, LvStep } from '../leanVsmTypes';

const NAMES = [
  'Order Entry', 'Engineering Release', 'Material Kitting', 'Saw Cut', 'Laser Profile', 'Deburr', 'Press Brake', 'Tack Weld',
  'Robot Weld', 'Weld Inspect', 'Shot Blast', 'Machine Datum', '5-Axis Finish', 'CMM Inspect', 'Wash', 'Paint Prep',
  'Powder Coat', 'Sub-Assembly', 'Functional Test', 'Pack & Despatch',
];

function step(i: number, future: boolean): LvStep {
  const office = i < 2;
  const slow = i === 12;
  return {
    id: `fx_${i}`,
    name: NAMES[i],
    owner: office ? 'Planning' : i < 11 ? 'Fabrication' : 'Machining & Finish',
    kind: office ? 'office' : 'shopfloor',
    vaTime: { value: slow ? 38 : office ? 20 : 6 + (i % 5) * 3, unit: 'min' },
    nvaTime: { value: office ? 25 : 4, unit: 'min' },
    ftes: slow ? 1 : 1 + (i % 2),
    pctCA: future ? 99 : 94 + (i % 5),
    changeover: { value: office ? 0 : future ? 10 : 45, unit: 'min' },
    uptime: future ? 95 : 85,
    batchSize: future ? 2 : 10,
    cadence: { value: office ? (future ? 0.5 : 2) : 0, unit: 'days' },
    inbound: future
      ? { kind: i === 11 ? 'supermarket' : i === 13 ? 'pacemaker' : 'fifo', wip: 4, maxCap: 4, label: '' }
      : { kind: 'push', wip: office ? 30 : 18 + (i % 4) * 6, maxCap: 0, label: '' },
  };
}

function map(future: boolean): LvMap {
  return {
    title: future ? 'Fabricated Frame Stream — Future State' : 'Fabricated Frame Stream — Current State',
    mode: 'hybrid',
    customer: { name: 'Frame Assembly', dailyDemand: 9, shifts: 2, hoursPerShift: 8, breakMinutes: 30 },
    steps: NAMES.map((_, i) => step(i, future)),
    finishedGoods: future ? { kind: 'supermarket', wip: 9, maxCap: 12, label: 'FG' } : { kind: 'push', wip: 60, maxCap: 0, label: 'FG' },
  };
}

export function sampleLeanVsmProject(): LvProject & { baselineLocked: boolean } {
  return { version: 1, current: map(false), future: map(true), baselineLocked: true };
}
