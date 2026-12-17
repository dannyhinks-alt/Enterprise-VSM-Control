import { describe, expect, it } from 'vitest';
import { STREAM_CARDS } from './kpiCards';
import { CONTROL_CARDS } from './kpiCardsControl';
import { CITE } from './citations';

describe('KPI & Control Guide content', () => {
  const all = [...STREAM_CARDS, ...CONTROL_CARDS];
  it('every card has What / Formula / When / When NOT / citations', () => {
    for (const c of all) {
      for (const f of [c.title, c.what, c.formula, c.whenUse, c.whenNot]) expect(f.length).toBeGreaterThan(8);
      expect(c.cites.length).toBeGreaterThan(0);
    }
    expect(new Set(all.map((c) => c.id)).size).toBe(all.length);
  });
  it('cites every required authority at least once', () => {
    const used = new Set(all.flatMap((c) => c.cites));
    for (const k of ['rs', 'hs', 'suri', 'toc', 'little', 'rein'] as const) expect(used.has(CITE[k])).toBe(true);
  });
});
