/**
 * Enterprise-VSM-Control macro domain model.
 * Pure TypeScript — no React, no DOM. Shared by the engine, state and UI layers.
 */

/** Position of a macro stream in the multi-tier product structure. */
export type Tier = 'child' | 'subcomponent' | 'subassembly' | 'module' | 'feeder' | 'runner' | 'bespoke';

/** One underlying micro-step from an imported .vsm.json, kept for the Inspector breakdown only. */
export interface StepSummary {
  name: string;
  owner: string;
  /** Effective cycle time per unit, seconds. */
  ctSec: number;
  /** Value-added touch time per unit, seconds. */
  vaSec: number;
  /** Queue dwell in front of the step, working days. */
  queueDays: number;
  /** Utilisation vs takt, 0–100+ points. */
  utilPct: number;
  /** %C&A / RFT, 0–100 points. */
  yieldPct: number;
  /** Inbound buffer kind from Lean-VSM (push / supermarket / pacemaker / fifo / flow). */
  inbound: string;
  isBottleneck: boolean;
}

/** Provenance of a macro box rolled up from a Lean-VSM .vsm.json file. */
export interface SourceFile {
  fileName: string;
  stepCount: number;
  /** ISO timestamp of the last import / refresh. */
  importedAt: string;
  /** Which Lean-VSM map the box rolls up ('current' or 'future'). */
  map: 'current' | 'future';
  steps: StepSummary[];
}

/** Load a macro stream places on a shared multi-route cell / monument. */
export interface Routing {
  cellId: string;
  /** Run hours per unit at the cell. */
  hoursPerUnit: number;
  /** Changeover hours per batch at the cell. */
  changeoverHours: number;
  /** Units per batch through the cell. */
  batchSize: number;
}

/** ONE Macro Process Box + ONE Macro Data Box on the enterprise canvas. */
export interface MacroNode {
  id: string;
  title: string;
  tier: Tier;
  /** Plain-English feeder / role label, e.g. "Feeder stream → Runner line". */
  role: string;
  /** Owning function — drives the Cross-Functional Swimlanes. */
  owner: string;
  /** Grid column (0 = raw / child tier, rightmost = end item) and row. */
  col: number;
  row: number;
  annualDemand: number;
  /** Rolled-up critical lead time through the whole stream, working days. */
  totalLeadDays: number;
  /** Rolled-up post-supermarket / pacemaker execution lead time, working days. */
  execLeadDays: number;
  /** Value-added touch time per unit, hours. */
  vaHours: number;
  /** Rolled throughput yield, 0–100 points. */
  rtyPct: number;
  bottleneckName: string;
  /** Peak bottleneck utilisation, 0–100+ points. */
  bottleneckUtilPct: number;
  /** Downstream macro node ids this stream feeds. */
  feedsInto: string[];
  routings: Routing[];
  source?: SourceFile;
  notes: string;
}

export type StoreKind = 'store' | 'supermarket';

/** Store / Supermarket (コ) on the link between an upstream and downstream stream. */
export interface Store {
  id: string;
  name: string;
  kind: StoreKind;
  fromId: string;
  toId: string;
  /** Units currently on hand. */
  onHand: number;
  /** null = auto: follow the upstream stream's execution lead time live. */
  replenLeadDays: number | null;
  /** Safety / variability buffer, working days. */
  safetyDays: number;
  /** Demand coefficient of variation (σ ÷ mean), 0–2. */
  demandCv: number;
  /** Service-level z score (1.65 ≈ 95%). */
  serviceZ: number;
  /** Replenishment order quantity in units (0 = one day of demand). */
  lotSize: number;
  /** Upstream units consumed per downstream unit (bill-of-materials quantity). */
  qtyPer: number;
}

/** Strategic CONWIP trolley loop wrapped around a runner line or project bay. */
export interface ConwipLoop {
  id: string;
  name: string;
  nodeId: string;
  trolleys: number;
  unitsPerTrolley: number;
  /** Store the loop releases material from when a trolley returns (optional). */
  feedStoreId: string | null;
}

/** Shared multi-route cell / monument several streams route through. */
export interface SharedCell {
  id: string;
  name: string;
  hoursPerDay: number;
}

/** Tactical POLCA card loop between two paired cells. */
export interface PolcaLoop {
  id: string;
  cellA: string;
  cellB: string;
  cards: number;
}

export interface MacroState {
  title: string;
  workingDaysPerYear: number;
  /** Available working hours per day (macro clock for PCE and queue delay). */
  hoursPerDay: number;
  nodes: MacroNode[];
  stores: Store[];
  conwip: ConwipLoop[];
  cells: SharedCell[];
  polca: PolcaLoop[];
}

export interface MacroProject {
  version: 1;
  kind: 'macro-vsm';
  current: MacroState;
  future: MacroState;
}

export type ViewMode = 'current' | 'future' | 'split';
export type StateKey = 'current' | 'future';

export type SelectionKind = 'node' | 'store' | 'conwip' | 'polca' | 'cell' | 'settings';
export interface Selection {
  kind: SelectionKind;
  id: string;
  state: StateKey;
}

export const TIER_ORDER: Tier[] = ['child', 'subcomponent', 'feeder', 'subassembly', 'module', 'runner', 'bespoke'];

export const TIER_LABEL: Record<Tier, string> = {
  child: 'Child Parts',
  subcomponent: 'Sub-Component',
  feeder: 'Feeder Stream',
  subassembly: 'Sub-Assembly',
  module: 'Major Module',
  runner: 'Runner End Item',
  bespoke: 'Bespoke System',
};
