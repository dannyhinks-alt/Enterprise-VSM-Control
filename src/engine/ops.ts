/**
 * Immutable edit operations on a MacroState. Every op returns a new state so
 * the undo stack and the live ripple (analyseMacro) stay trivially correct.
 */
import type { ConwipLoop, MacroNode, MacroProject, MacroState, PolcaLoop, Routing, SharedCell, StateKey, Store } from './types';
import { uid } from './math';

export const mapState = (p: MacroProject, key: StateKey, fn: (s: MacroState) => MacroState): MacroProject => ({ ...p, [key]: fn(p[key]) });

const patchById = <T extends { id: string }>(list: T[], id: string, patch: Partial<T>): T[] => list.map((x) => (x.id === id ? { ...x, ...patch } : x));

export const updateState = (s: MacroState, patch: Partial<Pick<MacroState, 'title' | 'workingDaysPerYear' | 'hoursPerDay'>>): MacroState => ({ ...s, ...patch });

export const updateNode = (s: MacroState, id: string, patch: Partial<MacroNode>): MacroState => ({ ...s, nodes: patchById(s.nodes, id, patch) });

/** First free grid row in a column. */
export function freeRow(s: MacroState, col: number): number {
  const used = new Set(s.nodes.filter((n) => n.col === col).map((n) => n.row));
  let r = 0;
  while (used.has(r)) r += 1;
  return r;
}

export function addNode(s: MacroState, node: MacroNode): MacroState {
  const clash = s.nodes.some((n) => n.col === node.col && n.row === node.row);
  const placed = clash ? { ...node, row: freeRow(s, node.col) } : node;
  return { ...s, nodes: [...s.nodes.filter((n) => n.id !== node.id), placed] };
}

/** Remove a node and every link, store, loop and routing that references it. */
export function removeNode(s: MacroState, id: string): MacroState {
  const stores = s.stores.filter((x) => x.fromId !== id && x.toId !== id);
  const storeIds = new Set(stores.map((x) => x.id));
  return {
    ...s,
    nodes: s.nodes.filter((n) => n.id !== id).map((n) => ({ ...n, feedsInto: n.feedsInto.filter((t) => t !== id) })),
    stores,
    conwip: s.conwip.filter((c) => c.nodeId !== id).map((c) => (c.feedStoreId && !storeIds.has(c.feedStoreId) ? { ...c, feedStoreId: null } : c)),
  };
}

/** Toggle a "feeds into" link; removing a link also removes the store on it. */
export function toggleLink(s: MacroState, fromId: string, toId: string): MacroState {
  if (fromId === toId) return s;
  const from = s.nodes.find((n) => n.id === fromId);
  if (!from) return s;
  const linked = from.feedsInto.includes(toId);
  const next = updateNode(s, fromId, { feedsInto: linked ? from.feedsInto.filter((t) => t !== toId) : [...from.feedsInto, toId] });
  if (!linked) return next;
  const st = s.stores.find((x) => x.fromId === fromId && x.toId === toId);
  return st ? removeStore(next, st.id) : next;
}

export function moveNode(s: MacroState, id: string, col: number, row: number): MacroState {
  const c = Math.max(0, Math.round(col));
  const r = Math.max(0, Math.round(row));
  const occupant = s.nodes.find((n) => n.id !== id && n.col === c && n.row === r);
  const me = s.nodes.find((n) => n.id === id);
  if (!me) return s;
  let next = updateNode(s, id, { col: c, row: r });
  if (occupant) next = updateNode(next, occupant.id, { col: me.col, row: me.row }); // swap
  return next;
}

export const updateStore = (s: MacroState, id: string, patch: Partial<Store>): MacroState => ({ ...s, stores: patchById(s.stores, id, patch) });

export function addStore(s: MacroState, fromId: string, toId: string, id = uid('store')): { state: MacroState; id: string } {
  const existing = s.stores.find((x) => x.fromId === fromId && x.toId === toId);
  if (existing) return { state: s, id: existing.id };
  const from = s.nodes.find((n) => n.id === fromId);
  const store: Store = {
    id,
    name: `${from?.title.split('—')[0].trim() ?? 'Stream'} Supermarket`,
    kind: 'supermarket',
    fromId,
    toId,
    onHand: 0,
    replenLeadDays: null,
    safetyDays: 1,
    demandCv: 0.3,
    serviceZ: 1.65,
    lotSize: 0,
    qtyPer: 1,
  };
  return { state: { ...s, stores: [...s.stores, store] }, id };
}

export const removeStore = (s: MacroState, id: string): MacroState => ({
  ...s,
  stores: s.stores.filter((x) => x.id !== id),
  conwip: s.conwip.map((c) => (c.feedStoreId === id ? { ...c, feedStoreId: null } : c)),
});

export const updateConwip = (s: MacroState, id: string, patch: Partial<ConwipLoop>): MacroState => ({ ...s, conwip: patchById(s.conwip, id, patch) });

export function addConwip(s: MacroState, nodeId: string, id = uid('cw')): { state: MacroState; id: string } {
  const existing = s.conwip.find((c) => c.nodeId === nodeId);
  if (existing) return { state: s, id: existing.id };
  const node = s.nodes.find((n) => n.id === nodeId);
  const feed = s.stores.find((x) => x.toId === nodeId);
  const loop: ConwipLoop = { id, name: `${node?.title.split('—')[0].trim() ?? 'Stream'} CONWIP`, nodeId, trolleys: 4, unitsPerTrolley: 1, feedStoreId: feed?.id ?? null };
  return { state: { ...s, conwip: [...s.conwip, loop] }, id };
}

export const removeConwip = (s: MacroState, id: string): MacroState => ({ ...s, conwip: s.conwip.filter((c) => c.id !== id) });

export const updateCell = (s: MacroState, id: string, patch: Partial<SharedCell>): MacroState => ({ ...s, cells: patchById(s.cells, id, patch) });

export function addCell(s: MacroState, name = 'New Shared Cell', id = uid('cell')): { state: MacroState; id: string } {
  return { state: { ...s, cells: [...s.cells, { id, name, hoursPerDay: 16 }] }, id };
}

export const removeCell = (s: MacroState, id: string): MacroState => ({
  ...s,
  cells: s.cells.filter((c) => c.id !== id),
  polca: s.polca.filter((p) => p.cellA !== id && p.cellB !== id),
  nodes: s.nodes.map((n) => ({ ...n, routings: n.routings.filter((r) => r.cellId !== id) })),
});

/** Insert / replace / remove (null) a node's routing through a cell. */
export function setRouting(s: MacroState, nodeId: string, cellId: string, routing: Omit<Routing, 'cellId'> | null): MacroState {
  const node = s.nodes.find((n) => n.id === nodeId);
  if (!node) return s;
  const others = node.routings.filter((r) => r.cellId !== cellId);
  return updateNode(s, nodeId, { routings: routing ? [...others, { ...routing, cellId }] : others });
}

export const updatePolca = (s: MacroState, id: string, patch: Partial<PolcaLoop>): MacroState => ({ ...s, polca: patchById(s.polca, id, patch) });

export function addPolca(s: MacroState, cellA: string, cellB: string, id = uid('pl')): { state: MacroState; id: string } {
  return { state: { ...s, polca: [...s.polca, { id, cellA, cellB, cards: 4 }] }, id };
}

export const removePolca = (s: MacroState, id: string): MacroState => ({ ...s, polca: s.polca.filter((p) => p.id !== id) });
