/**
 * The subset of the Lean-VSM `.vsm.json` export this app reads.
 * Mirrors Lean-VSM's `Project { version, current, future, baselineLocked }`
 * shape; every field is optional because imported files are untrusted.
 */

export type LvTimeUnit = 'sec' | 'min' | 'hr' | 'days';
export interface LvDuration {
  value?: number;
  unit?: LvTimeUnit;
}

export interface LvBuffer {
  kind?: 'push' | 'supermarket' | 'pacemaker' | 'fifo' | 'flow';
  wip?: number;
  maxCap?: number;
  label?: string;
}

export interface LvStep {
  id?: string;
  name?: string;
  owner?: string;
  kind?: 'office' | 'shopfloor';
  vaTime?: LvDuration;
  nvaTime?: LvDuration;
  ftes?: number;
  pctCA?: number;
  changeover?: LvDuration;
  uptime?: number;
  batchSize?: number;
  cadence?: LvDuration;
  inbound?: LvBuffer;
}

export interface LvCustomer {
  name?: string;
  dailyDemand?: number;
  shifts?: number;
  hoursPerShift?: number;
  breakMinutes?: number;
}

export interface LvMap {
  title?: string;
  mode?: 'transactional' | 'manufacturing' | 'hybrid';
  customer?: LvCustomer;
  steps?: LvStep[];
  finishedGoods?: LvBuffer;
}

export interface LvProject {
  version?: number;
  current?: LvMap;
  future?: LvMap | null;
}
