import { describe, expect, it } from 'vitest';
import { analyseMacro } from '../macroEngine';
import { flagshipCurrent, flagshipFuture } from '../flagship';
import { updateConwip, updateStore, updateCell, updateNode } from '../ops';
import { EXCESS_FACTOR } from '../storeEngine';

describe('CONWIP trolley ripple (Little\'s Law)', () => {
  it('controlled execution LT = trolleys × units ÷ daily demand, proportional to trolley count', () => {
    const s = flagshipFuture();
    const a = analyseMacro(s).conwip.cw_runner;
    expect(a.controlledLeadDays).toBeCloseTo((5 * 4) / (1000 / 230), 6);
    const s2 = updateConwip(s, 'cw_runner', { trolleys: 10 });
    expect(analyseMacro(s2).conwip.cw_runner.controlledLeadDays).toBeCloseTo(2 * a.controlledLeadDays, 6);
  });

  it('trolley count ripples into the node, the end-item ladder and store checks', () => {
    const s = flagshipFuture();
    const a = analyseMacro(s);
    const b = analyseMacro(updateConwip(s, 'cw_runner', { trolleys: 8 }));
    expect(b.nodes.t_runner.effExecDays).toBeGreaterThan(a.nodes.t_runner.effExecDays);
    expect(b.terminals.find((t) => t.nodeId === 't_runner')!.criticalDays).toBeGreaterThan(a.terminals.find((t) => t.nodeId === 't_runner')!.criticalDays);
    // 8 trolleys × 4 units × qtyPer 4 = 128 > 90 on hand → feeding supermarket starves
    expect(b.stores.s_child_runner.status).toBe('starvation');
    expect(b.conwip.cw_runner.status).toBe('store-starved');
    expect(b.conflicts.some((c) => c.label.includes('Starvation Risk'))).toBe(true);
  });

  it('flags WIP below critical WIP (Factory Physics)', () => {
    const s = updateNode(flagshipFuture(), 't_runner', { vaHours: 200 });
    expect(analyseMacro(updateConwip(s, 'cw_runner', { trolleys: 1, unitsPerTrolley: 1 })).conwip.cw_runner.status).toBe('below-critical');
  });
});

describe('Store / supermarket starvation & bloat conflicts', () => {
  it('flags starvation when cover < replenishment LT + safety', () => {
    const a = analyseMacro(flagshipCurrent()).stores.s_sub_sa;
    expect(a.status).toBe('starvation');
    expect(a.coverDays).toBeLessThan(a.replenLeadDays + a.safetyBufferDays);
    expect(a.decouples).toBe(false);
  });

  it(`flags excess WIP when cover > ${EXCESS_FACTOR}× target max`, () => {
    const a = analyseMacro(flagshipCurrent()).stores.s_child_runner;
    expect(a.status).toBe('excess');
    expect(a.coverDays).toBeGreaterThan(EXCESS_FACTOR * a.targetMaxDays);
  });

  it('auto replenishment LT follows the upstream stream live; sizing formulas hold', () => {
    const s = flagshipFuture();
    const a = analyseMacro(s);
    const st = a.stores.s_sub_sa;
    expect(st.replenAuto).toBe(true);
    expect(st.replenLeadDays).toBeCloseTo(a.nodes.n_subcomp.effExecDays, 6);
    expect(st.reorder).toBeCloseTo(st.dailyDemand * st.replenLeadDays + st.safetyStock, 6);
    expect(st.max).toBeCloseTo(st.reorder + st.cycleStock, 6);
    const slower = updateNode(s, 'n_subcomp', { execLeadDays: 6, totalLeadDays: 8 });
    expect(analyseMacro(slower).stores.s_sub_sa.status).toBe('starvation');
  });

  it('a starving store breaks decoupling so upstream lead time leaks into the decoupled ladder', () => {
    const s = flagshipFuture();
    const healthy = analyseMacro(s).nodes.t_bespoke.pathDecoupledDays;
    const starved = analyseMacro(updateStore(s, 's_mod_bespoke', { onHand: 0 })).nodes.t_bespoke.pathDecoupledDays;
    expect(starved).toBeGreaterThan(healthy);
  });
});

describe('Shared multi-route cell overload & POLCA', () => {
  it('sums demand + changeover load and flags > 100% overload with congestion fed back', () => {
    const a = analyseMacro(flagshipCurrent());
    const m = a.cells.c_5axis;
    expect(m.utilPct).toBeGreaterThan(100);
    expect(m.status).toBe('overload');
    expect(m.congestionDays).toBeGreaterThan(0);
    expect(a.nodes.n_subcomp.congestionDays).toBeGreaterThan(0);
    expect(a.cells.c_paint.status).toBe('caution');
  });

  it('adding capacity clears the overload and shortens affected streams', () => {
    const s = flagshipCurrent();
    const before = analyseMacro(s).nodes.n_subcomp.effTotalDays;
    const after = analyseMacro(updateCell(s, 'c_5axis', { hoursPerDay: 24 }));
    expect(after.cells.c_5axis.status).toBe('ok');
    expect(after.nodes.n_subcomp.effTotalDays).toBeLessThan(before);
  });

  it('POLCA loops report aggregate load and Suri card sizing', () => {
    const a = analyseMacro(flagshipFuture());
    expect(a.polca).toHaveLength(2);
    for (const p of a.polca) {
      expect(p.recommendedCards).toBeGreaterThanOrEqual(1);
      expect(p.status).toBe('ok');
    }
  });

  it('ladder chains reconcile with the critical-path and decoupled totals', () => {
    for (const t of analyseMacro(flagshipFuture()).terminals) {
      expect(t.chain.reduce((x, c) => x + c.leadDays, 0)).toBeCloseTo(t.criticalDays, 6);
      expect(t.decChain.reduce((x, c) => x + c.execDays, 0)).toBeCloseTo(t.decoupledDays, 6);
      expect(t.decoupledDays).toBeLessThan(t.criticalDays);
    }
  });

  it('flagship future state resolves every current-state conflict', () => {
    expect(analyseMacro(flagshipCurrent()).conflicts.length).toBeGreaterThan(0);
    expect(analyseMacro(flagshipFuture()).conflicts).toHaveLength(0);
  });
});
