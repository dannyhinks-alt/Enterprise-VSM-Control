/**
 * `.macro-vsm.json` serialisation + defensive parsing. Pure: no storage or
 * file APIs here (those live in src/state). Every numeric field is coerced
 * through NaN guards so a hand-edited or truncated file can never poison the
 * live ripple maths.
 */
import type { ConwipLoop, MacroNode, MacroProject, MacroState, PolcaLoop, Routing, SharedCell, StepSummary, Store, Tier } from './types';
import { TIER_ORDER } from './types';
import { nonNeg, num } from './math';

const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);
const arr = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});

function routing(raw: unknown): Routing {
  const r = obj(raw);
  return { cellId: str(r.cellId), hoursPerUnit: nonNeg(r.hoursPerUnit), changeoverHours: nonNeg(r.changeoverHours), batchSize: Math.max(1, nonNeg(r.batchSize, 1)) };
}

function step(raw: unknown): StepSummary {
  const s = obj(raw);
  return {
    name: str(s.name, 'Step'),
    owner: str(s.owner),
    ctSec: nonNeg(s.ctSec),
    vaSec: nonNeg(s.vaSec),
    queueDays: nonNeg(s.queueDays),
    utilPct: nonNeg(s.utilPct),
    yieldPct: nonNeg(s.yieldPct, 100),
    inbound: str(s.inbound, 'push'),
    isBottleneck: Boolean(s.isBottleneck),
  };
}

function node(raw: unknown, i: number): MacroNode {
  const n = obj(raw);
  const src = n.source ? obj(n.source) : null;
  const tier = TIER_ORDER.includes(n.tier as Tier) ? (n.tier as Tier) : 'feeder';
  return {
    id: str(n.id, `node_${i}`),
    title: str(n.title, 'Untitled stream'),
    tier,
    role: str(n.role),
    owner: str(n.owner, 'Operations'),
    col: Math.max(0, Math.round(nonNeg(n.col))),
    row: Math.max(0, Math.round(nonNeg(n.row))),
    annualDemand: nonNeg(n.annualDemand),
    totalLeadDays: nonNeg(n.totalLeadDays),
    execLeadDays: nonNeg(n.execLeadDays, nonNeg(n.totalLeadDays)),
    vaHours: nonNeg(n.vaHours),
    rtyPct: Math.min(100, nonNeg(n.rtyPct, 100)),
    bottleneckName: str(n.bottleneckName, '—'),
    bottleneckUtilPct: nonNeg(n.bottleneckUtilPct),
    feedsInto: arr<unknown>(n.feedsInto).filter((x): x is string => typeof x === 'string'),
    routings: arr(n.routings).map(routing),
    notes: str(n.notes),
    ...(src
      ? {
          source: {
            fileName: str(src.fileName, 'stream.vsm.json'),
            stepCount: Math.round(nonNeg(src.stepCount)),
            importedAt: str(src.importedAt),
            map: src.map === 'future' ? 'future' : 'current',
            steps: arr(src.steps).map(step),
          },
        }
      : {}),
  };
}

function store(raw: unknown, i: number): Store {
  const s = obj(raw);
  const lt = s.replenLeadDays;
  return {
    id: str(s.id, `store_${i}`),
    name: str(s.name, 'Store'),
    kind: s.kind === 'supermarket' ? 'supermarket' : 'store',
    fromId: str(s.fromId),
    toId: str(s.toId),
    onHand: nonNeg(s.onHand),
    replenLeadDays: lt === null || lt === undefined ? null : nonNeg(lt),
    safetyDays: nonNeg(s.safetyDays, 1),
    demandCv: Math.min(2, nonNeg(s.demandCv, 0.3)),
    serviceZ: Math.min(4, nonNeg(s.serviceZ, 1.65)),
    lotSize: nonNeg(s.lotSize),
    qtyPer: nonNeg(s.qtyPer, 1),
  };
}

const conwip = (raw: unknown, i: number): ConwipLoop => {
  const c = obj(raw);
  return {
    id: str(c.id, `cw_${i}`),
    name: str(c.name, 'CONWIP loop'),
    nodeId: str(c.nodeId),
    trolleys: Math.round(nonNeg(c.trolleys, 1)),
    unitsPerTrolley: nonNeg(c.unitsPerTrolley, 1),
    feedStoreId: typeof c.feedStoreId === 'string' && c.feedStoreId ? c.feedStoreId : null,
  };
};

const cell = (raw: unknown, i: number): SharedCell => {
  const c = obj(raw);
  return { id: str(c.id, `cell_${i}`), name: str(c.name, 'Shared cell'), hoursPerDay: Math.max(0.1, nonNeg(c.hoursPerDay, 16)) };
};

const polca = (raw: unknown, i: number): PolcaLoop => {
  const p = obj(raw);
  return { id: str(p.id, `pl_${i}`), cellA: str(p.cellA), cellB: str(p.cellB), cards: Math.round(nonNeg(p.cards, 1)) };
};

export function parseState(raw: unknown): MacroState | null {
  const s = obj(raw);
  if (!Array.isArray(s.nodes)) return null;
  return {
    title: str(s.title, 'Enterprise Map'),
    workingDaysPerYear: Math.max(1, num(s.workingDaysPerYear, 230)),
    hoursPerDay: Math.max(0.1, num(s.hoursPerDay, 16)),
    nodes: arr(s.nodes).map(node),
    stores: arr(s.stores).map(store),
    conwip: arr(s.conwip).map(conwip),
    cells: arr(s.cells).map(cell),
    polca: arr(s.polca).map(polca),
  };
}

/** Validate an unknown JSON value into a MacroProject (null if it is not one). */
export function parseMacroProject(raw: unknown): MacroProject | null {
  const p = obj(raw);
  const current = parseState(p.current);
  if (!current) return null;
  const future = parseState(p.future) ?? structuredClone(current);
  return { version: 1, kind: 'macro-vsm', current, future };
}

export function parseMacroText(text: string): MacroProject | null {
  try {
    return parseMacroProject(JSON.parse(text));
  } catch {
    return null;
  }
}

export const serialiseProject = (p: MacroProject): string => JSON.stringify(p, null, 2);

export function projectFileName(p: MacroProject): string {
  const slug = p.current.title.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'enterprise-map';
  return `${slug}.macro-vsm.json`;
}
