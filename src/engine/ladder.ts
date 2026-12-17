/**
 * Macro Sawtooth Lead-Time Ladder.
 *  Critical-Path Total Lead Time  = longest chain of stream lead times to an end item,
 *                                   ignoring every store (what the customer waits if
 *                                   everything is made to order from scratch).
 *  Decoupled Execution Lead Time  = lead time from the nearest HEALTHY store / supermarket
 *                                   (コ) to the customer. A starving store breaks the
 *                                   decoupling and upstream lead time leaks back in.
 */
import type { MacroState } from './types';

export interface NodeLead {
  total: number;
  exec: number;
  va: number;
}

export interface LadderSegment {
  nodeId: string;
  title: string;
  leadDays: number;
  execDays: number;
  vaDays: number;
  /** Store sitting on the link from the previous chain node into this one. */
  storeId: string | null;
  storeDecouples: boolean;
}

export interface TerminalPath {
  nodeId: string;
  title: string;
  criticalDays: number;
  decoupledDays: number;
  chain: LadderSegment[];
  /** The chain that actually sets the decoupled execution lead time (starts after a healthy store). */
  decChain: LadderSegment[];
}

export interface PathResult {
  pathTotal: Record<string, number>;
  pathDecoupled: Record<string, number>;
  terminals: TerminalPath[];
}

export type EdgeStore = (fromId: string, toId: string) => { id: string; decouples: boolean } | undefined;

export function computePaths(state: MacroState, lead: Record<string, NodeLead>, storeOn: EdgeStore): PathResult {
  const ids = new Set(state.nodes.map((n) => n.id));
  const preds: Record<string, string[]> = {};
  for (const n of state.nodes) preds[n.id] = [];
  for (const n of state.nodes) for (const t of n.feedsInto) if (ids.has(t) && t !== n.id) preds[t].push(n.id);

  const pathTotal: Record<string, number> = {};
  const pathDecoupled: Record<string, number> = {};
  const bestPred: Record<string, string | null> = {};
  const bestDecPred: Record<string, string | null> = {};

  const total = (id: string, seen: Set<string>): number => {
    if (pathTotal[id] !== undefined) return pathTotal[id];
    if (seen.has(id)) return 0; // cycle guard
    seen.add(id);
    let best = 0;
    let arg: string | null = null;
    for (const p of preds[id]) {
      const v = total(p, seen);
      if (arg === null || v > best) {
        best = v;
        arg = p;
      }
    }
    seen.delete(id);
    bestPred[id] = arg;
    return (pathTotal[id] = (lead[id]?.total ?? 0) + best);
  };

  const decoupled = (id: string, seen: Set<string>): number => {
    if (pathDecoupled[id] !== undefined) return pathDecoupled[id];
    if (seen.has(id)) return 0;
    seen.add(id);
    let best = 0;
    let arg: string | null = null;
    for (const p of preds[id]) {
      const st = storeOn(p, id);
      if (st && st.decouples) continue;
      const v = decoupled(p, seen);
      if (arg === null || v > best) {
        best = v;
        arg = p;
      }
    }
    bestDecPred[id] = arg;
    seen.delete(id);
    return (pathDecoupled[id] = (lead[id]?.exec ?? 0) + best);
  };

  for (const n of state.nodes) {
    total(n.id, new Set());
    decoupled(n.id, new Set());
  }

  const terminals: TerminalPath[] = state.nodes
    .filter((n) => !n.feedsInto.some((t) => ids.has(t) && t !== n.id))
    .map((n) => {
      const trace = (links: Record<string, string | null>): string[] => {
        const order: string[] = [];
        const guard = new Set<string>();
        for (let cur: string | null = n.id; cur && !guard.has(cur); cur = links[cur] ?? null) {
          guard.add(cur);
          order.unshift(cur);
        }
        return order;
      };
      const segments = (order: string[]): LadderSegment[] =>
        order.map((id, i) => {
          const node = state.nodes.find((x) => x.id === id);
          const st = i > 0 ? storeOn(order[i - 1], id) : undefined;
          return {
            nodeId: id,
            title: node?.title ?? id,
            leadDays: lead[id]?.total ?? 0,
            execDays: lead[id]?.exec ?? 0,
            vaDays: lead[id]?.va ?? 0,
            storeId: st?.id ?? null,
            storeDecouples: Boolean(st?.decouples),
          };
        });
      return {
        nodeId: n.id,
        title: n.title,
        criticalDays: pathTotal[n.id],
        decoupledDays: pathDecoupled[n.id],
        chain: segments(trace(bestPred)),
        decChain: segments(trace(bestDecPred)),
      };
    });

  return { pathTotal, pathDecoupled, terminals };
}
