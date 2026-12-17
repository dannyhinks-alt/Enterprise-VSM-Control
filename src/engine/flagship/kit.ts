/** Terse constructors for the flagship training model. Pure data helpers. */
import type { ConwipLoop, MacroNode, PolcaLoop, Routing, SharedCell, Store, StoreKind, Tier } from '../types';

export interface Kpis {
  total: number;
  exec: number;
  va: number;
  rty: number;
  bn: string;
  util: number;
}

export function node(
  id: string,
  title: string,
  tier: Tier,
  place: [col: number, row: number],
  owner: string,
  role: string,
  annualDemand: number,
  k: Kpis,
  feedsInto: string[],
  routings: Routing[] = [],
  notes = '',
): MacroNode {
  return {
    id,
    title,
    tier,
    role,
    owner,
    col: place[0],
    row: place[1],
    annualDemand,
    totalLeadDays: k.total,
    execLeadDays: k.exec,
    vaHours: k.va,
    rtyPct: k.rty,
    bottleneckName: k.bn,
    bottleneckUtilPct: k.util,
    feedsInto,
    routings,
    notes,
  };
}

export const route = (cellId: string, hoursPerUnit: number, changeoverHours: number, batchSize: number): Routing => ({
  cellId,
  hoursPerUnit,
  changeoverHours,
  batchSize,
});

export function store(
  id: string,
  name: string,
  kind: StoreKind,
  link: [fromId: string, toId: string],
  onHand: number,
  o: Partial<Pick<Store, 'replenLeadDays' | 'safetyDays' | 'demandCv' | 'serviceZ' | 'lotSize' | 'qtyPer'>> = {},
): Store {
  return {
    id,
    name,
    kind,
    fromId: link[0],
    toId: link[1],
    onHand,
    replenLeadDays: o.replenLeadDays ?? null,
    safetyDays: o.safetyDays ?? 1,
    demandCv: o.demandCv ?? 0.3,
    serviceZ: o.serviceZ ?? 1.65,
    lotSize: o.lotSize ?? 0,
    qtyPer: o.qtyPer ?? 1,
  };
}

export const cell = (id: string, name: string, hoursPerDay: number): SharedCell => ({ id, name, hoursPerDay });

export const conwip = (id: string, name: string, nodeId: string, trolleys: number, unitsPerTrolley: number, feedStoreId: string | null): ConwipLoop => ({
  id,
  name,
  nodeId,
  trolleys,
  unitsPerTrolley,
  feedStoreId,
});

export const polca = (id: string, cellA: string, cellB: string, cards: number): PolcaLoop => ({ id, cellA, cellB, cards });

/** Stable ids shared by both states so Split Diff can pair boxes. */
export const ID = {
  child: 'n_child',
  sub: 'n_subcomp',
  harness: 'f_harness',
  hyd: 'f_hydraulics',
  sa: 'n_subassy',
  mod: 'n_module',
  runner: 't_runner',
  bespoke: 't_bespoke',
  machining: 'c_5axis',
  paint: 'c_paint',
  test: 'c_test',
} as const;
