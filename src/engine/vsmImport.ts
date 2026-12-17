/**
 * Lean-VSM `.vsm.json` ingestion. Each imported file — however many steps it
 * holds — collapses into ONE MacroNode per state (current ← file.current,
 * future ← file.future ?? file.current). Micro-steps never explode onto the
 * macro canvas: they only live in `node.source.steps` for the Inspector.
 */
import type { MacroNode, StateKey, Tier } from './types';
import type { LvMap, LvProject } from './leanVsmTypes';
import { rollupMap } from './vsmRollup';
import { nonNeg, round, uid } from './math';

function isLvMap(m: unknown): m is LvMap {
  if (!m || typeof m !== 'object') return false;
  const v = m as LvMap;
  return Array.isArray(v.steps) && !!v.customer && typeof v.customer === 'object';
}

/** Validate an unknown JSON value as a Lean-VSM project. Also accepts a bare map. */
export function parseVsmFile(raw: unknown): LvProject | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as LvProject;
  if (isLvMap(p.current)) return { version: 1, current: p.current, future: isLvMap(p.future) ? p.future : null };
  if (isLvMap(raw)) return { version: 1, current: raw, future: null };
  return null;
}

/** Parse file text; null when the text is not JSON or not a Lean-VSM export. */
export function parseVsmText(text: string): LvProject | null {
  try {
    return parseVsmFile(JSON.parse(text));
  } catch {
    return null;
  }
}

/** The Lean-VSM map a given macro state rolls up. */
export function mapFor(project: LvProject, state: StateKey): { map: LvMap; key: 'current' | 'future' } {
  if (state === 'future' && project.future) return { map: project.future, key: 'future' };
  return { map: project.current as LvMap, key: 'current' };
}

/** Overwrite a node's rolled-up KPIs + source badge from a file, keeping placement, links and routings. */
export function applyRollup(node: MacroNode, project: LvProject, fileName: string, state: StateKey, workingDays: number): MacroNode {
  const { map, key } = mapFor(project, state);
  const r = rollupMap(map);
  return {
    ...node,
    title: node.source || !node.title ? r.title : node.title,
    annualDemand: round(r.dailyDemand * Math.max(1, nonNeg(workingDays, 230)), 1),
    totalLeadDays: round(r.totalLeadDays, 3),
    execLeadDays: round(r.execLeadDays, 3),
    vaHours: round(r.vaHours, 4),
    rtyPct: round(r.rtyPct, 2),
    bottleneckName: r.bottleneckName,
    bottleneckUtilPct: round(r.bottleneckUtilPct, 1),
    source: { fileName, stepCount: r.stepCount, importedAt: new Date().toISOString(), map: key, steps: r.steps },
  };
}

/** Guess a sensible tier from the rolled-up lead time so an import lands in a plausible column. */
export function guessTier(totalLeadDays: number): Tier {
  if (totalLeadDays < 1) return 'child';
  if (totalLeadDays <= 10) return 'subcomponent';
  return 'feeder';
}

const BLANK: Omit<MacroNode, 'id' | 'title' | 'tier' | 'col' | 'row'> = {
  role: 'Imported Lean-VSM stream',
  owner: 'Operations',
  annualDemand: 0,
  totalLeadDays: 0,
  execLeadDays: 0,
  vaHours: 0,
  rtyPct: 100,
  bottleneckName: '—',
  bottleneckUtilPct: 0,
  feedsInto: [],
  routings: [],
  notes: '',
};

/** Build the matching current + future macro nodes for one imported file. */
export function nodesFromFile(
  project: LvProject,
  fileName: string,
  place: { col: number; row: number },
  workingDays: number,
  id = uid('stream'),
): { current: MacroNode; future: MacroNode } {
  const seed: MacroNode = { ...BLANK, id, title: '', tier: 'feeder', col: place.col, row: place.row };
  const current = applyRollup(seed, project, fileName, 'current', workingDays);
  const tier = guessTier(current.totalLeadDays);
  const future = applyRollup(seed, project, fileName, 'future', workingDays);
  return { current: { ...current, tier }, future: { ...future, tier } };
}
