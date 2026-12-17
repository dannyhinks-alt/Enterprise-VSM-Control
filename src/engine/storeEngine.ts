/**
 * Store / Supermarket (コ) sizing and conflict detection.
 *  Consumption d          = downstream daily demand × qty per
 *  Cycle stock            = replenishment lot (0 → one day of demand)
 *  Safety / variability   = d × safety days + z × CV × d × √LT
 *  Reorder trigger        = d × LT + safety
 *  Recommended Min / Max  = safety / reorder + cycle
 *  Live Days of Cover     = on hand ÷ d
 *  ⚠️ Starvation Risk     : cover < LT + safety buffer, or a CONWIP release > on hand
 *  ⚠️ Excess WIP          : cover > 2.5 × target max cover
 */
import type { MacroState, Store } from './types';
import { dailyOf, nonNeg, safeDiv } from './math';

export const EXCESS_FACTOR = 2.5;

export type StoreStatus = 'ok' | 'starvation' | 'excess' | 'idle';

export interface StoreMetrics {
  id: string;
  name: string;
  kind: Store['kind'];
  fromId: string;
  toId: string;
  dailyDemand: number;
  replenLeadDays: number;
  replenAuto: boolean;
  cycleStock: number;
  safetyStock: number;
  safetyBufferDays: number;
  min: number;
  reorder: number;
  max: number;
  onHand: number;
  coverDays: number;
  targetMaxDays: number;
  conwipDraw: number;
  status: StoreStatus;
  reasons: string[];
  /** A healthy store decouples its link; a starving one lets upstream lead time leak through. */
  decouples: boolean;
}

/**
 * @param upstreamExecDays live execution lead time per node id (auto replenishment LT).
 */
export function analyseStores(state: MacroState, upstreamExecDays: Record<string, number>): Record<string, StoreMetrics> {
  const byId = new Map(state.nodes.map((n) => [n.id, n] as const));
  const out: Record<string, StoreMetrics> = {};
  for (const s of state.stores) {
    const to = byId.get(s.toId);
    const d = dailyOf(to?.annualDemand ?? 0, state.workingDaysPerYear) * Math.max(0, nonNeg(s.qtyPer, 1));
    const replenAuto = s.replenLeadDays === null || s.replenLeadDays === undefined;
    const lt = replenAuto ? nonNeg(upstreamExecDays[s.fromId]) : nonNeg(s.replenLeadDays);
    const safety = d * nonNeg(s.safetyDays) + nonNeg(s.serviceZ) * nonNeg(s.demandCv) * d * Math.sqrt(lt);
    const cycle = nonNeg(s.lotSize) > 0 ? nonNeg(s.lotSize) : d;
    const reorder = d * lt + safety;
    const max = reorder + cycle;
    const onHand = nonNeg(s.onHand);
    const conwipDraw = state.conwip
      .filter((c) => c.feedStoreId === s.id)
      .reduce((t, c) => t + nonNeg(c.trolleys) * nonNeg(c.unitsPerTrolley) * Math.max(0, nonNeg(s.qtyPer, 1)), 0);

    const reasons: string[] = [];
    let status: StoreStatus = 'ok';
    let coverDays = 0;
    let targetMaxDays = 0;
    if (d <= 1e-9) {
      status = 'idle';
      reasons.push('No downstream demand — store has nothing to cover.');
    } else {
      coverDays = safeDiv(onHand, d);
      targetMaxDays = safeDiv(max, d);
      const bufferDays = safeDiv(safety, d);
      if (coverDays < lt + bufferDays) reasons.push(`Cover ${coverDays.toFixed(1)} d < replenishment ${lt.toFixed(1)} d + safety ${bufferDays.toFixed(1)} d`);
      if (conwipDraw > onHand) reasons.push(`CONWIP trolley release needs ${Math.ceil(conwipDraw)} units but only ${Math.floor(onHand)} on hand`);
      if (reasons.length) status = 'starvation';
      else if (coverDays > EXCESS_FACTOR * targetMaxDays) {
        status = 'excess';
        reasons.push(`Cover ${coverDays.toFixed(1)} d > ${EXCESS_FACTOR}× target max ${targetMaxDays.toFixed(1)} d`);
      }
    }
    out[s.id] = {
      id: s.id,
      name: s.name,
      kind: s.kind,
      fromId: s.fromId,
      toId: s.toId,
      dailyDemand: d,
      replenLeadDays: lt,
      replenAuto,
      cycleStock: cycle,
      safetyStock: safety,
      safetyBufferDays: safeDiv(safety, d),
      min: safety,
      reorder,
      max,
      onHand,
      coverDays,
      targetMaxDays,
      conwipDraw,
      status,
      reasons,
      decouples: status !== 'starvation',
    };
  }
  return out;
}
