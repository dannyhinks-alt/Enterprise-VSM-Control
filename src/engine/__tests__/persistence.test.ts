import { describe, expect, it } from 'vitest';
import { parseMacroProject, parseMacroText, serialiseProject, projectFileName } from '../persistence';
import { flagshipProject } from '../flagship';
import { nodesFromFile } from '../vsmImport';
import { addNode, mapState } from '../ops';
import { applyClear, CLEAR_OPS } from '../clearOps';
import { initHistory, pushHistory, undo, redo } from '../history';
import { analyseMacro } from '../macroEngine';
import { lvProject } from './fixtures';

describe('.macro-vsm.json round-trip persistence', () => {
  it('round-trips the flagship project losslessly', () => {
    const p = flagshipProject();
    expect(parseMacroText(serialiseProject(p))).toEqual(p);
  });

  it('round-trips imported streams with their step breakdown', () => {
    const { current, future } = nodesFromFile(lvProject(24), 's.vsm.json', { col: 0, row: 5 }, 230, 'imp');
    let p = mapState(flagshipProject(), 'current', (s) => addNode(s, current));
    p = mapState(p, 'future', (s) => addNode(s, future));
    const back = parseMacroText(serialiseProject(p))!;
    expect(back.current.nodes.find((n) => n.id === 'imp')?.source?.steps).toHaveLength(24);
    expect(back).toEqual(p);
  });

  it('rejects garbage and names files *.macro-vsm.json', () => {
    expect(parseMacroText('nope')).toBeNull();
    expect(parseMacroProject({ current: {} })).toBeNull();
    expect(projectFileName(flagshipProject())).toMatch(/\.macro-vsm\.json$/);
  });
});

describe('Clear / Reset and Undo / Redo', () => {
  it('offers exactly four clear / reset options that all produce valid projects', () => {
    expect(CLEAR_OPS).toHaveLength(4);
    for (const { op } of CLEAR_OPS) {
      const p = applyClear(flagshipProject(), op);
      expect(() => analyseMacro(p.current)).not.toThrow();
      expect(() => analyseMacro(p.future)).not.toThrow();
    }
    expect(applyClear(flagshipProject(), 'clear-all').current.nodes).toHaveLength(0);
  });

  it('removes only imported streams', () => {
    const { current } = nodesFromFile(lvProject(5), 'a.vsm.json', { col: 0, row: 5 }, 230, 'imp');
    const p = mapState(flagshipProject(), 'current', (s) => addNode(s, current));
    const cleared = applyClear(p, 'clear-imports');
    expect(cleared.current.nodes.some((n) => n.id === 'imp')).toBe(false);
    expect(cleared.current.nodes).toHaveLength(flagshipProject().current.nodes.length);
  });

  it('undo / redo walk the snapshot stack', () => {
    const a = flagshipProject();
    const b = applyClear(a, 'clear-all');
    let h = pushHistory(initHistory(a), b);
    h = undo(h);
    expect(h.present).toBe(a);
    h = redo(h);
    expect(h.present).toBe(b);
  });
});
