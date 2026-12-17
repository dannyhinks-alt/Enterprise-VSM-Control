/**
 * Strategic CONWIP trolley loops (Hopp & Spearman, Factory Physics).
 *  WIP cap                     = trolleys × units per trolley
 *  Controlled execution LT     = WIP cap ÷ daily demand        (Little's Law)
 *  Critical WIP W₀             = bottleneck rate r_b × raw process time T₀
 *  WIP cap < W₀  → the loop cannot sustain demand (throughput-starved).
 */
import type { ConwipLoop, MacroState } from './types';
import { dailyOf, nonNeg, safeDiv } from './math';

export type ConwipStatus = 'ok' | 'below-critical' | 'store-starved' | 'idle';

export interface ConwipMetrics {
  id: string;
  name: string;
  nodeId: string;
  wipCap: number;
  dailyDemand: number;
  controlledLeadDays: number;
  /** Raw process time T₀ in working days. */
  rawProcessDays: number;
  criticalWip: number;
  status: ConwipStatus;
  reasons: string[];
}

export function analyseConwip(
  state: MacroState,
  storeStarved: (storeId: string) => boolean,
): Record<string, ConwipMetrics> {
  const byId = new Map(state.nodes.map((n) => [n.id, n] as const));
  const hpd = Math.max(0.1, nonNeg(state.hoursPerDay, 16));
  const out: Record<string, ConwipMetrics> = {};
  for (const c of state.conwip) {
    const node = byId.get(c.nodeId);
    const d = dailyOf(node?.annualDemand ?? 0, state.workingDaysPerYear);
    const wipCap = nonNeg(c.trolleys) * nonNeg(c.unitsPerTrolley);
    const rawProcessDays = safeDiv(nonNeg(node?.vaHours), hpd);
    const util = nonNeg(node?.bottleneckUtilPct) / 100;
    const rb = util > 0 ? safeDiv(d, util) : d;
    const criticalWip = rb * rawProcessDays;
    const reasons: string[] = [];
    let status: ConwipStatus = 'ok';
    if (d <= 1e-9) {
      status = 'idle';
      reasons.push('No demand on this loop.');
    } else if (c.feedStoreId && storeStarved(c.feedStoreId)) {
      status = 'store-starved';
      reasons.push('Feeding store cannot fill the released trolleys.');
    } else if (wipCap + 1e-9 < criticalWip) {
      status = 'below-critical';
      reasons.push(`WIP cap ${wipCap} < critical WIP ${criticalWip.toFixed(1)} — throughput will fall below demand.`);
    }
    out[c.id] = {
      id: c.id,
      name: c.name,
      nodeId: c.nodeId,
      wipCap,
      dailyDemand: d,
      controlledLeadDays: d > 1e-9 ? safeDiv(wipCap, d) : 0,
      rawProcessDays,
      criticalWip,
      status,
      reasons,
    };
  }
  return out;
}

/** The loop (if any) wrapped around a node. */
export const loopFor = (loops: ConwipLoop[], nodeId: string): ConwipLoop | undefined => loops.find((l) => l.nodeId === nodeId);
