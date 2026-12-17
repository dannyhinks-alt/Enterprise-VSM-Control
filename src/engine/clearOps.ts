/** The four Clear / Reset menu operations. Pure project → project transforms. */
import type { MacroProject, MacroState } from './types';
import { blankState, flagshipProject } from './flagship';
import { removeNode } from './ops';

export type ClearOp = 'clear-imports' | 'future-from-current' | 'reset-flagship' | 'clear-all';

export const CLEAR_OPS: { op: ClearOp; label: string; hint: string; danger?: boolean }[] = [
  { op: 'clear-imports', label: 'Remove imported .vsm.json streams', hint: 'Keeps the hand-built macro boxes; drops every box rolled up from a Lean-VSM file (both states).' },
  { op: 'future-from-current', label: 'Reset Future State from Current', hint: 'Copies the Current State over the Future State so you can redesign it from the baseline.' },
  { op: 'reset-flagship', label: 'Restore Flagship Training Model', hint: 'Reloads the pre-built multi-tier Current vs Future training model.' },
  { op: 'clear-all', label: 'Clear everything (blank canvas)', hint: 'Empties both states — start a new enterprise map from imports.', danger: true },
];

const withoutImports = (s: MacroState): MacroState =>
  s.nodes.filter((n) => n.source).reduce((acc, n) => removeNode(acc, n.id), s);

export function applyClear(p: MacroProject, op: ClearOp): MacroProject {
  switch (op) {
    case 'clear-imports':
      return { ...p, current: withoutImports(p.current), future: withoutImports(p.future) };
    case 'future-from-current':
      return { ...p, future: { ...structuredClone(p.current), title: p.current.title.replace(/Current State/i, 'Future State') } };
    case 'reset-flagship':
      return flagshipProject();
    case 'clear-all':
      return { version: 1, kind: 'macro-vsm', current: blankState('Enterprise Map — Current State'), future: blankState('Enterprise Map — Future State') };
  }
}
