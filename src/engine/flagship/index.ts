/** The flagship Current vs Future training project. */
import type { MacroProject, MacroState } from '../types';
import { flagshipCurrent } from './current';
import { flagshipFuture } from './future';

export function flagshipProject(): MacroProject {
  return { version: 1, kind: 'macro-vsm', current: flagshipCurrent(), future: flagshipFuture() };
}

export function blankState(title = 'Untitled Enterprise Map'): MacroState {
  return { title, workingDaysPerYear: 230, hoursPerDay: 16, nodes: [], stores: [], conwip: [], cells: [], polca: [] };
}

export { flagshipCurrent, flagshipFuture };
