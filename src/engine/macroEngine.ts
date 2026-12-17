/**
 * The live ripple: one pure call recalculates the whole Macro Value Stream —
 * shared-cell load → congestion → CONWIP-locked lead times → store sizing &
 * starvation → decoupling → critical-path & decoupled ladders → conflicts.
 */
import type { MacroState, SelectionKind } from './types';
import { analyseCells, analysePolca, type CellMetrics, type PolcaMetrics } from './cellEngine';
import { analyseConwip, type ConwipMetrics } from './conwipEngine';
import { analyseStores, type StoreMetrics } from './storeEngine';
import { computePaths, type NodeLead, type TerminalPath } from './ladder';
import { dailyOf, nonNeg, safeDiv } from './math';

export interface NodeMetrics {
  id: string;
  dailyDemand: number;
  effTotalDays: number;
  effExecDays: number;
  vaDays: number;
  pcePct: number;
  congestionDays: number;
  conwipId: string | null;
  pathTotalDays: number;
  pathDecoupledDays: number;
}

export type Severity = 'red' | 'amber';

export interface Conflict {
  id: string;
  severity: Severity;
  label: string;
  targetKind: SelectionKind;
  targetId: string;
  detail: string;
}

export interface MacroTotals {
  storeUnits: number;
  storeDaysAvg: number;
  conwipWip: number;
  red: number;
  amber: number;
  maxCriticalDays: number;
  maxDecoupledDays: number;
  avgPcePct: number;
  overloadedCells: number;
}

export interface MacroAnalysis {
  nodes: Record<string, NodeMetrics>;
  cells: Record<string, CellMetrics>;
  polca: PolcaMetrics[];
  stores: Record<string, StoreMetrics>;
  conwip: Record<string, ConwipMetrics>;
  terminals: TerminalPath[];
  conflicts: Conflict[];
  totals: MacroTotals;
}

export function analyseMacro(state: MacroState): MacroAnalysis {
  const hpd = Math.max(0.1, nonNeg(state.hoursPerDay, 16));
  const cells = analyseCells(state);
  const polca = analysePolca(state.polca, cells, state);
  const prelim = analyseConwip(state, () => false);

  const lead: Record<string, NodeLead> = {};
  const congestion: Record<string, number> = {};
  const loopOf: Record<string, string> = {};
  for (const c of state.conwip) loopOf[c.nodeId] = c.id;
  for (const n of state.nodes) {
    const cellIds = [...new Set(n.routings.map((r) => r.cellId))];
    const cong = cellIds.reduce((t, id) => t + (cells[id]?.congestionDays ?? 0), 0);
    const baseTotal = nonNeg(n.totalLeadDays);
    const baseExec = Math.min(baseTotal, nonNeg(n.execLeadDays, baseTotal));
    const loop = loopOf[n.id] ? prelim[loopOf[n.id]] : undefined;
    const exec = loop && loop.status !== 'idle' ? loop.controlledLeadDays : baseExec;
    const total = baseTotal - baseExec + exec;
    congestion[n.id] = cong;
    lead[n.id] = { total: total + cong, exec: exec + cong, va: safeDiv(nonNeg(n.vaHours), hpd) };
  }

  const execDays: Record<string, number> = {};
  for (const id of Object.keys(lead)) execDays[id] = lead[id].exec;
  const stores = analyseStores(state, execDays);
  const conwip = analyseConwip(state, (sid) => stores[sid]?.status === 'starvation');
  const storeOn = (from: string, to: string) => {
    const s = state.stores.find((x) => x.fromId === from && x.toId === to);
    return s ? { id: s.id, decouples: stores[s.id]?.decouples ?? false } : undefined;
  };
  const paths = computePaths(state, lead, storeOn);

  const nodes: Record<string, NodeMetrics> = {};
  for (const n of state.nodes) {
    const l = lead[n.id];
    nodes[n.id] = {
      id: n.id,
      dailyDemand: dailyOf(n.annualDemand, state.workingDaysPerYear),
      effTotalDays: l.total,
      effExecDays: l.exec,
      vaDays: l.va,
      pcePct: safeDiv(l.va, l.total) * 100,
      congestionDays: congestion[n.id],
      conwipId: loopOf[n.id] ?? null,
      pathTotalDays: paths.pathTotal[n.id] ?? l.total,
      pathDecoupledDays: paths.pathDecoupled[n.id] ?? l.exec,
    };
  }

  const conflicts = collectConflicts(stores, cells, conwip, polca);
  const storeList = Object.values(stores);
  const nodeList = Object.values(nodes);
  return {
    nodes,
    cells,
    polca,
    stores,
    conwip,
    terminals: paths.terminals,
    conflicts,
    totals: {
      storeUnits: storeList.reduce((t, s) => t + s.onHand, 0),
      storeDaysAvg: safeDiv(storeList.reduce((t, s) => t + s.coverDays, 0), storeList.length),
      conwipWip: Object.values(conwip).reduce((t, c) => t + c.wipCap, 0),
      red: conflicts.filter((c) => c.severity === 'red').length,
      amber: conflicts.filter((c) => c.severity === 'amber').length,
      maxCriticalDays: Math.max(0, ...paths.terminals.map((t) => t.criticalDays)),
      maxDecoupledDays: Math.max(0, ...paths.terminals.map((t) => t.decoupledDays)),
      avgPcePct: safeDiv(nodeList.reduce((t, n) => t + n.pcePct, 0), nodeList.length),
      overloadedCells: Object.values(cells).filter((c) => c.status === 'overload').length,
    },
  };
}

function collectConflicts(
  stores: Record<string, StoreMetrics>,
  cells: Record<string, CellMetrics>,
  conwip: Record<string, ConwipMetrics>,
  polca: PolcaMetrics[],
): Conflict[] {
  const out: Conflict[] = [];
  for (const s of Object.values(stores)) {
    if (s.status === 'starvation') out.push({ id: `st:${s.id}`, severity: 'red', label: '⚠️ Starvation Risk', targetKind: 'store', targetId: s.id, detail: `${s.name}: ${s.reasons.join('; ')}` });
    if (s.status === 'excess') out.push({ id: `ex:${s.id}`, severity: 'amber', label: '⚠️ Excess WIP', targetKind: 'store', targetId: s.id, detail: `${s.name}: ${s.reasons.join('; ')}` });
  }
  for (const c of Object.values(cells)) {
    if (c.status === 'ok') continue;
    const red = c.status === 'overload';
    out.push({ id: `cell:${c.id}`, severity: red ? 'red' : 'amber', label: red ? '⚠️ Overload > 100%' : '⚠️ Caution > 85%', targetKind: 'cell', targetId: c.id, detail: `${c.name} at ${Math.round(c.utilPct)}% load (+${c.congestionDays.toFixed(1)} d congestion fed back)` });
  }
  for (const c of Object.values(conwip)) {
    if (c.status === 'below-critical' || c.status === 'store-starved') out.push({ id: `cw:${c.id}`, severity: c.status === 'store-starved' ? 'red' : 'amber', label: c.status === 'store-starved' ? '⚠️ Trolley Starved' : '⚠️ Below Critical WIP', targetKind: 'conwip', targetId: c.id, detail: `${c.name}: ${c.reasons.join('; ')}` });
  }
  for (const p of polca) {
    if (p.status !== 'ok') out.push({ id: `pl:${p.id}`, severity: p.status === 'overload' ? 'red' : 'amber', label: p.status === 'overload' ? '⚠️ POLCA Loop Overload' : '⚠️ POLCA Loop Caution', targetKind: 'polca', targetId: p.id, detail: `${p.nameA} ↔ ${p.nameB} aggregate load ${Math.round(p.aggregateLoadPct)}%` });
    if (p.deck === 'tight') out.push({ id: `pd:${p.id}`, severity: 'amber', label: '⚠️ Card Deck Tight', targetKind: 'polca', targetId: p.id, detail: `${p.nameA} ↔ ${p.nameB}: ${p.cards} cards < recommended ${p.recommendedCards}` });
  }
  return out;
}
