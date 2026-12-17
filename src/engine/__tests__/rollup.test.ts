import { describe, expect, it } from 'vitest';
import { rollupMap } from '../vsmRollup';
import { nodesFromFile, parseVsmText, applyRollup } from '../vsmImport';
import { addNode } from '../ops';
import { analyseMacro } from '../macroEngine';
import { flagshipCurrent } from '../flagship';
import { lvProject } from './fixtures';

describe('.vsm.json single-box roll-up ingestion', () => {
  it('collapses a 22-step stream into ONE macro node with full roll-up KPIs', () => {
    const p = lvProject(22);
    const text = JSON.stringify(p);
    const parsed = parseVsmText(text)!;
    expect(parsed).not.toBeNull();
    const { current, future } = nodesFromFile(parsed, 'heat-treat.vsm.json', { col: 1, row: 4 }, 230);
    const state = addNode(flagshipCurrent(), current);
    expect(state.nodes.length).toBe(flagshipCurrent().nodes.length + 1); // ONE box, not 22
    expect(current.source?.stepCount).toBe(22);
    expect(current.source?.steps).toHaveLength(22);
    expect(current.source?.fileName).toBe('heat-treat.vsm.json');
    expect(current.bottleneckName).toBe('Heat Treat');
    expect(current.annualDemand).toBeCloseTo(20 * 230, 5);
    expect(current.totalLeadDays).toBeGreaterThan(0);
    expect(current.rtyPct).toBeCloseTo(100 * 0.99 ** 22, 1);
    expect(future.source?.map).toBe('future');
    expect(future.totalLeadDays).toBeLessThan(current.totalLeadDays);
  });

  it('matches Lean-VSM arithmetic: queue = WIP ÷ demand, takt-based utilisation, PCE', () => {
    const r = rollupMap(lvProject(3, 99, false).current!);
    const spd = 2 * (8 * 3600 - 30 * 60);
    // 3 push buffers × 100 / 20 + FG 40 / 20 = 17 days of queue
    const processDays = (3 * 90 * 1.15) / spd;
    expect(r.totalLeadDays).toBeCloseTo(17 + processDays, 6);
    expect(r.vaHours).toBeCloseTo((3 * 60) / 3600, 6);
    expect(r.pcePct).toBeCloseTo(((3 * 60) / (r.totalLeadDays * spd)) * 100, 6);
    expect(r.bottleneckUtilPct).toBeCloseTo((90 * 1.15) / (spd / 20) * 100, 4);
  });

  it('splits decoupled execution lead time at the most downstream supermarket / pacemaker', () => {
    const r = rollupMap(lvProject(22).future!);
    expect(r.execLeadDays).toBeLessThan(r.totalLeadDays);
    expect(r.execLeadDays).toBeGreaterThan(0);
  });

  it('refresh keeps placement, links and routings but replaces KPIs', () => {
    const p = lvProject(15);
    const { current } = nodesFromFile(p, 'a.vsm.json', { col: 2, row: 3 }, 230);
    const linked = { ...current, feedsInto: ['t_runner'], routings: [{ cellId: 'c_paint', hoursPerUnit: 1, changeoverHours: 0, batchSize: 1 }] };
    const faster = lvProject(15);
    faster.current!.customer!.dailyDemand = 40;
    const refreshed = applyRollup(linked, faster, 'a.vsm.json', 'current', 230);
    expect(refreshed.col).toBe(2);
    expect(refreshed.feedsInto).toEqual(['t_runner']);
    expect(refreshed.routings).toHaveLength(1);
    expect(refreshed.annualDemand).toBeCloseTo(40 * 230, 5);
    expect(refreshed.totalLeadDays).toBeLessThan(linked.totalLeadDays);
  });

  it('re-importing an updated stream ripples into the macro analysis', () => {
    const p = lvProject(20);
    const s0 = flagshipCurrent();
    const { current } = nodesFromFile(p, 'x.vsm.json', { col: 3, row: 3 }, 230, 'imp');
    const linked = addNode(s0, { ...current, feedsInto: ['t_bespoke'] });
    const before = analyseMacro(linked).nodes.t_bespoke.pathTotalDays;
    const slower = lvProject(20);
    slower.current!.steps!.forEach((s) => (s.inbound = { kind: 'push', wip: 5000 }));
    const node = linked.nodes.find((n) => n.id === 'imp')!;
    const updated = { ...linked, nodes: linked.nodes.map((n) => (n.id === 'imp' ? applyRollup(node, slower, 'x.vsm.json', 'current', 230) : n)) };
    expect(analyseMacro(updated).nodes.t_bespoke.pathTotalDays).toBeGreaterThan(before);
  });

  it('rejects non-Lean-VSM JSON and accepts a bare map', () => {
    expect(parseVsmText('not json')).toBeNull();
    expect(parseVsmText('{"foo":1}')).toBeNull();
    expect(parseVsmText(JSON.stringify(lvProject(4).current))).not.toBeNull();
  });
});
