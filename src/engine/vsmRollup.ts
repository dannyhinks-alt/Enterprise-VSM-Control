/**
 * Single-Box Roll-Up: analyses ONE Lean-VSM map (any number of micro-steps)
 * into the handful of macro KPIs shown on ONE Macro Process Box + Data Box.
 * The arithmetic mirrors Lean-VSM's engine (Rother & Shook ladder, takt,
 * Little's-Law queue dwell, pacemaker split) so the numbers reconcile.
 */
import type { StepSummary } from './types';
import type { LvBuffer, LvDuration, LvMap, LvStep } from './leanVsmTypes';
import { clamp, nonNeg, num, safeDiv } from './math';

const PUSH_CONTEXT_SWITCH = 1.15;
const MIN_YIELD = 0.05;

export interface RollupMetrics {
  title: string;
  stepCount: number;
  dailyDemand: number;
  secondsPerDay: number;
  totalLeadDays: number;
  execLeadDays: number;
  vaHours: number;
  pcePct: number;
  rtyPct: number;
  bottleneckName: string;
  bottleneckUtilPct: number;
  steps: StepSummary[];
}

/** Available working seconds per day = shifts × (shift length − breaks). */
export function secondsPerDayOf(map: LvMap): number {
  const c = map.customer ?? {};
  const shifts = nonNeg(c.shifts, 1) || 1;
  const perShift = Math.max(0, nonNeg(c.hoursPerShift, 8) * 3600 - nonNeg(c.breakMinutes, 0) * 60);
  return Math.max(1, shifts * perShift);
}

/** Duration → seconds; 'days' are WORKING days so they use the available time per day. */
export function durationSec(d: LvDuration | undefined, spd: number): number {
  const v = nonNeg(d?.value);
  switch (d?.unit) {
    case 'min':
      return v * 60;
    case 'hr':
      return v * 3600;
    case 'days':
      return v * spd;
    default:
      return v;
  }
}

const yieldOf = (pct: unknown): number => clamp(num(pct, 100) / 100, MIN_YIELD, 1);

function isOffice(step: LvStep, mode: LvMap['mode']): boolean {
  if (mode === 'transactional') return true;
  if (mode === 'manufacturing') return false;
  return step.kind === 'office';
}

/** Effective cycle time per unit (seconds) including C/O share, uptime loss and push context-switching. */
function cycleTime(step: LvStep, office: boolean, spd: number): { va: number; ct: number } {
  const va = durationSec(step.vaTime, spd);
  const nva = durationSec(step.nvaTime, spd);
  let ct = va + nva;
  if (!office) {
    const batch = Math.max(1, nonNeg(step.batchSize, 1));
    const uptime = clamp(num(step.uptime, 100) / 100 || 1, 0.05, 1);
    ct = (va + nva + durationSec(step.changeover, spd) / batch) / uptime;
  }
  const push = (step.inbound?.kind ?? 'push') === 'push';
  return { va, ct: ct * (push ? PUSH_CONTEXT_SWITCH : 1) };
}

/** Queue dwell (working days) of the buffer in front of a step, by Little's Law + batch wait. */
function dwellDays(buffer: LvBuffer | undefined, demand: number, batchDelay: number): number {
  const kind = buffer?.kind ?? 'push';
  const wip = nonNeg(buffer?.wip);
  const cap = nonNeg(buffer?.maxCap);
  if (kind === 'flow') return 0;
  const capped = kind !== 'push' && cap > 0 ? Math.min(wip, cap) : wip;
  return safeDiv(capped, demand) + (kind === 'push' ? batchDelay : 0);
}

function batchDelayDays(step: LvStep, office: boolean, spd: number, demand: number): number {
  if (office) return durationSec(step.cadence, spd) / spd / 2;
  return safeDiv(Math.max(1, nonNeg(step.batchSize, 1)) - 1, 2 * demand);
}

/** Roll an entire Lean-VSM map up into ONE macro box's KPIs. Never returns NaN. */
export function rollupMap(map: LvMap): RollupMetrics {
  const spd = secondsPerDayOf(map);
  const demand = nonNeg(map.customer?.dailyDemand);
  const takt = safeDiv(spd, demand, 0);
  const steps = Array.isArray(map.steps) ? map.steps : [];

  const calc = steps.map((s) => {
    const office = isOffice(s, map.mode);
    const { va, ct } = cycleTime(s, office, spd);
    const interval = ct / Math.max(0.1, nonNeg(s.ftes, 1) || 1);
    const queue = dwellDays(s.inbound, demand, batchDelayDays(s, office, spd, demand));
    return { va, ct, interval, queue, util: takt > 0 ? (interval / takt) * 100 : 0 };
  });
  const fgDwell = dwellDays(map.finishedGoods, demand, 0);

  let bn = -1;
  calc.forEach((c, i) => {
    if (bn < 0 || c.interval > calc[bn].interval + 1e-9) bn = i;
  });

  const va = calc.reduce((t, c) => t + c.va, 0);
  const processDays = calc.reduce((t, c) => t + c.ct, 0) / spd;
  const queueDays = calc.reduce((t, c) => t + c.queue, 0) + fgDwell;
  const totalLeadDays = queueDays + processDays;

  // Pacemaker split: everything up to the most downstream pacemaker (else supermarket)
  // is decoupled upstream dwell; what follows is the execution lead time.
  const kinds = [...steps.map((s) => s.inbound?.kind ?? 'push'), map.finishedGoods?.kind ?? 'push'];
  const findLast = (k: string) => kinds.lastIndexOf(k as never);
  const gate = findLast('pacemaker') >= 0 ? findLast('pacemaker') : findLast('supermarket');
  let upstream = 0;
  if (gate >= 0) {
    const dwellTo = calc.filter((_, i) => i <= gate).reduce((t, c) => t + c.queue, 0) + (gate >= steps.length ? fgDwell : 0);
    upstream = dwellTo + calc.filter((_, i) => i < gate).reduce((t, c) => t + c.ct, 0) / spd;
  }
  const execLeadDays = Math.max(0, totalLeadDays - upstream);
  const rty = steps.reduce((p, s) => p * yieldOf(s.pctCA), 1);

  return {
    title: String(map.title ?? 'Imported value stream'),
    stepCount: steps.length,
    dailyDemand: demand,
    secondsPerDay: spd,
    totalLeadDays,
    execLeadDays,
    vaHours: va / 3600,
    pcePct: safeDiv(va, totalLeadDays * spd) * 100,
    rtyPct: steps.length ? rty * 100 : 100,
    bottleneckName: bn >= 0 ? String(steps[bn].name ?? `Step ${bn + 1}`) : '—',
    bottleneckUtilPct: bn >= 0 ? calc[bn].util : 0,
    steps: steps.map((s, i) => ({
      name: String(s.name ?? `Step ${i + 1}`),
      owner: String(s.owner ?? ''),
      ctSec: calc[i].ct,
      vaSec: calc[i].va,
      queueDays: calc[i].queue,
      utilPct: calc[i].util,
      yieldPct: yieldOf(s.pctCA) * 100,
      inbound: s.inbound?.kind ?? 'push',
      isBottleneck: i === bn,
    })),
  };
}
