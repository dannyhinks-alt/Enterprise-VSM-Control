/**
 * Shared Multi-Route Cell load + Tactical POLCA loops.
 * Load = Σ over every stream routed through the cell of
 *        (daily demand × run h/unit) + (daily demand ÷ batch × C/O h).
 * > 85% = Caution, > 100% = Overload (Hopp & Spearman: queue time explodes
 * as utilisation → 1). Congestion delay beyond the 85% knee is fed back into
 * every stream routed through the cell.
 */
import type { MacroState, PolcaLoop } from './types';
import { dailyOf, nonNeg, safeDiv } from './math';

export const CAUTION_PCT = 85;
export const OVERLOAD_PCT = 100;
const KNEE = CAUTION_PCT / 100;
const MAX_U = 0.95;
const MAX_DELAY_DAYS = 90;

export type LoadStatus = 'ok' | 'caution' | 'overload';

export interface CellContribution {
  nodeId: string;
  title: string;
  runHours: number;
  coHours: number;
}

export interface CellMetrics {
  id: string;
  name: string;
  hoursPerDay: number;
  loadHours: number;
  utilPct: number;
  status: LoadStatus;
  jobsPerDay: number;
  /** Mean hours per job (batch) at the cell. */
  meanJobHours: number;
  /** Extra queue delay (working days) beyond the 85% knee fed back into routed streams. */
  congestionDays: number;
  /** Cell flow time = job time + VUT queue wait, working days. */
  flowDays: number;
  contributors: CellContribution[];
}

export const statusOf = (pct: number): LoadStatus => (pct > OVERLOAD_PCT ? 'overload' : pct > CAUTION_PCT ? 'caution' : 'ok');

/** Kingman / VUT queue wait in hours (V = 1 for exponential arrivals & service). */
function waitHours(u: number, meanJobHours: number): number {
  const x = Math.min(MAX_U, Math.max(0, u));
  return safeDiv(x, 1 - x) * meanJobHours;
}

export function analyseCells(state: MacroState): Record<string, CellMetrics> {
  const out: Record<string, CellMetrics> = {};
  for (const cell of state.cells) {
    const hpd = Math.max(0.1, nonNeg(cell.hoursPerDay, 8));
    const contributors: CellContribution[] = [];
    let jobs = 0;
    for (const n of state.nodes) {
      for (const r of n.routings) {
        if (r.cellId !== cell.id) continue;
        const d = dailyOf(n.annualDemand, state.workingDaysPerYear);
        const batch = Math.max(1, nonNeg(r.batchSize, 1));
        const run = d * nonNeg(r.hoursPerUnit);
        const co = safeDiv(d, batch) * nonNeg(r.changeoverHours);
        jobs += safeDiv(d, batch);
        contributors.push({ nodeId: n.id, title: n.title, runHours: run, coHours: co });
      }
    }
    const loadHours = contributors.reduce((t, c) => t + c.runHours + c.coHours, 0);
    const u = safeDiv(loadHours, hpd);
    const meanJobHours = safeDiv(loadHours, jobs);
    const congestion = Math.max(0, waitHours(u, meanJobHours) - waitHours(KNEE, meanJobHours)) / hpd;
    out[cell.id] = {
      id: cell.id,
      name: cell.name,
      hoursPerDay: hpd,
      loadHours,
      utilPct: u * 100,
      status: statusOf(u * 100),
      jobsPerDay: jobs,
      meanJobHours,
      congestionDays: Math.min(MAX_DELAY_DAYS, congestion),
      flowDays: Math.min(MAX_DELAY_DAYS, (meanJobHours + waitHours(u, meanJobHours)) / hpd),
      contributors,
    };
  }
  return out;
}

export type DeckStatus = 'tight' | 'ok' | 'loose';

export interface PolcaMetrics {
  id: string;
  cellA: string;
  cellB: string;
  nameA: string;
  nameB: string;
  cards: number;
  aggregateLoadPct: number;
  status: LoadStatus;
  /** Suri's POLCA sizing: (LT_A + LT_B) × jobs per day through the pair. */
  recommendedCards: number;
  deck: DeckStatus;
}

export function analysePolca(loops: PolcaLoop[], cells: Record<string, CellMetrics>, state: MacroState): PolcaMetrics[] {
  return loops.map((p) => {
    const a = cells[p.cellA];
    const b = cells[p.cellB];
    const load = Math.max(a?.utilPct ?? 0, b?.utilPct ?? 0);
    // Jobs per day that actually travel A → B (streams routed through both cells).
    let pairJobs = 0;
    for (const n of state.nodes) {
      const ra = n.routings.find((r) => r.cellId === p.cellA);
      const rb = n.routings.find((r) => r.cellId === p.cellB);
      if (ra && rb) pairJobs += safeDiv(dailyOf(n.annualDemand, state.workingDaysPerYear), Math.max(1, nonNeg(rb.batchSize, 1)));
    }
    if (pairJobs === 0) pairJobs = Math.min(a?.jobsPerDay ?? 0, b?.jobsPerDay ?? 0);
    const recommended = Math.max(1, Math.ceil(((a?.flowDays ?? 0) + (b?.flowDays ?? 0)) * pairJobs));
    const cards = Math.max(0, Math.round(nonNeg(p.cards)));
    return {
      id: p.id,
      cellA: p.cellA,
      cellB: p.cellB,
      nameA: a?.name ?? '?',
      nameB: b?.name ?? '?',
      cards,
      aggregateLoadPct: load,
      status: statusOf(load),
      recommendedCards: recommended,
      deck: cards < recommended ? 'tight' : cards > recommended * 2 + 1 ? 'loose' : 'ok',
    };
  });
}
