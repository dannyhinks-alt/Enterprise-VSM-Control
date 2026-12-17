/**
 * Flagship training model — CURRENT STATE (push, no supermarkets, no WIP caps).
 * High-mix contrast: 6,000/yr child parts (< 1 day) → 2,000/yr sub-components
 * (hours–2 weeks) → 80/yr sub-assemblies (20 d) → 20/yr major modules (40 d),
 * with converging feeder streams into 1,000/yr runners and 1/yr bespoke systems.
 */
import type { MacroState } from '../types';
import { ID, cell, node, route, store } from './kit';

export function flagshipCurrent(): MacroState {
  return {
    title: 'Flagship Enterprise — Current State',
    workingDaysPerYear: 230,
    hoursPerDay: 16,
    nodes: [
      node(ID.child, 'Child Parts — Laser, Punch & Press', 'child', [0, 0], 'Fabrication', 'Tier 4 · high-volume child parts', 6000,
        { total: 0.8, exec: 0.8, va: 0.4, rty: 97, bn: 'Turret Punch', util: 88 }, [ID.sub, ID.runner, ID.sa],
        [route(ID.paint, 0.15, 1.5, 25)], 'Runs big batches to dodge changeovers; floods downstream with stock.'),
      node(ID.harness, 'Feeder: Wiring Harness & PCB Kits', 'feeder', [0, 2], 'Electrical', 'Feeder stream → runners & sub-assemblies', 1200,
        { total: 6, exec: 6, va: 3, rty: 95, bn: 'Crimp & Terminate', util: 82 }, [ID.runner, ID.sa]),
      node(ID.sub, 'Sub-Components — CNC Machining & Weld', 'subcomponent', [1, 0], 'Machining', 'Tier 3 · hours to 2 weeks', 2000,
        { total: 12, exec: 12, va: 2.5, rty: 92, bn: '5-Axis Mill', util: 104 }, [ID.runner, ID.sa],
        [route(ID.machining, 1.1, 3, 20), route(ID.paint, 0.3, 1.5, 20)], 'Shares the 5-axis monument with three other streams.'),
      node(ID.hyd, 'Feeder: Hydraulic & Pneumatic Kits', 'feeder', [1, 2], 'Supply Chain', 'Feeder stream → major modules', 300,
        { total: 9, exec: 9, va: 1.5, rty: 97, bn: 'Hose Assembly', util: 75 }, [ID.mod]),
      node(ID.sa, 'Sub-Assemblies — Frames & Drives', 'subassembly', [2, 1], 'Assembly', 'Tier 2 · 20-day build', 80,
        { total: 20, exec: 20, va: 18, rty: 90, bn: 'Frame Weld', util: 95 }, [ID.mod, ID.bespoke],
        [route(ID.machining, 4, 4, 2), route(ID.test, 2, 0, 1)]),
      node(ID.mod, 'Major Modules — Power & Control', 'module', [3, 1], 'Module Build', 'Tier 1 · 40-day project build', 20,
        { total: 40, exec: 40, va: 60, rty: 88, bn: 'Module Wiring', util: 97 }, [ID.bespoke],
        [route(ID.machining, 10, 6, 1), route(ID.paint, 3, 2, 1), route(ID.test, 12, 0, 1)]),
      node(ID.runner, 'Front-End Runner Assemblies', 'runner', [4, 0], 'Final Assembly', 'End item · 1,000/yr runner line', 1000,
        { total: 7, exec: 7, va: 6, rty: 93, bn: 'Final Assembly Line', util: 96 }, [],
        [route(ID.machining, 0.4, 2, 10), route(ID.paint, 1, 2, 10), route(ID.test, 1.5, 0, 1)]),
      node(ID.bespoke, 'Bespoke Back-End Systems', 'bespoke', [4, 2], 'Systems Integration', 'End item · 1/yr engineered-to-order', 1,
        { total: 115, exec: 115, va: 900, rty: 80, bn: 'Systems Integration Bay', util: 98 }, [],
        [route(ID.test, 240, 0, 1)], '6–12 month programme; waits on every upstream tier.'),
    ],
    stores: [
      store('s_child_runner', 'Child Parts Push Store', 'store', [ID.child, ID.runner], 1500, { qtyPer: 4, lotSize: 400, demandCv: 0.4 }),
      store('s_sub_sa', 'Sub-Component Push Store', 'store', [ID.sub, ID.sa], 2, { qtyPer: 6, safetyDays: 2, demandCv: 0.4 }),
    ],
    conwip: [],
    cells: [cell(ID.machining, '5-Axis Machining Monument', 16), cell(ID.paint, 'Paint & Powder Coat Line', 16), cell(ID.test, 'Test & Commissioning Bay', 12)],
    polca: [],
  };
}
