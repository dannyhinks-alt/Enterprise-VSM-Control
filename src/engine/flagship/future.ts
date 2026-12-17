/**
 * Flagship training model — FUTURE STATE: supermarkets (コ) decouple the tiers,
 * Strategic CONWIP trolleys cap the runner line and module project bays,
 * Tactical POLCA cards pace the shared cells, SMED cuts monument load.
 */
import type { MacroState } from '../types';
import { ID, cell, conwip, node, polca, route, store } from './kit';

export function flagshipFuture(): MacroState {
  return {
    title: 'Flagship Enterprise — Future State',
    workingDaysPerYear: 230,
    hoursPerDay: 16,
    nodes: [
      node(ID.child, 'Child Parts — Laser, Punch & Press', 'child', [0, 0], 'Fabrication', 'Tier 4 · high-volume child parts', 6000,
        { total: 0.4, exec: 0.4, va: 0.38, rty: 98.5, bn: 'Turret Punch', util: 80 }, [ID.sub, ID.runner, ID.sa],
        [route(ID.paint, 0.15, 0.5, 50)], 'Kanban-replenished from the child-parts supermarkets.'),
      node(ID.harness, 'Feeder: Wiring Harness & PCB Kits', 'feeder', [0, 2], 'Electrical', 'Feeder stream → runners & sub-assemblies', 1200,
        { total: 3, exec: 3, va: 2.8, rty: 98, bn: 'Crimp & Terminate', util: 78 }, [ID.runner, ID.sa]),
      node(ID.sub, 'Sub-Components — CNC Machining & Weld', 'subcomponent', [1, 0], 'Machining', 'Tier 3 · hours to 2 weeks', 2000,
        { total: 3, exec: 1.5, va: 2.2, rty: 97, bn: '5-Axis Mill', util: 82 }, [ID.runner, ID.sa],
        [route(ID.machining, 0.9, 0.75, 10), route(ID.paint, 0.3, 0.5, 10)], 'SMED on fixtures; POLCA-paced into paint.'),
      node(ID.hyd, 'Feeder: Hydraulic & Pneumatic Kits', 'feeder', [1, 2], 'Supply Chain', 'Feeder stream → major modules', 300,
        { total: 5, exec: 5, va: 1.4, rty: 98, bn: 'Hose Assembly', util: 70 }, [ID.mod]),
      node(ID.sa, 'Sub-Assemblies — Frames & Drives', 'subassembly', [2, 1], 'Assembly', 'Tier 2 · 20-day build', 80,
        { total: 16, exec: 12, va: 16, rty: 96, bn: 'Frame Weld', util: 84 }, [ID.mod, ID.bespoke],
        [route(ID.machining, 4, 1, 1), route(ID.test, 2, 0, 1)]),
      node(ID.mod, 'Major Modules — Power & Control', 'module', [3, 1], 'Module Build', 'Tier 1 · 40-day project build', 20,
        { total: 40, exec: 40, va: 55, rty: 95, bn: 'Module Wiring', util: 85 }, [ID.bespoke],
        [route(ID.machining, 10, 1.5, 1), route(ID.paint, 3, 0.5, 1), route(ID.test, 12, 0, 1)], 'Project-bay CONWIP: a new module starts only when a bay frees.'),
      node(ID.runner, 'Front-End Runner Assemblies', 'runner', [4, 0], 'Final Assembly', 'End item · 1,000/yr runner line', 1000,
        { total: 5, exec: 5, va: 5.5, rty: 98, bn: 'Final Assembly Line', util: 86 }, [],
        [route(ID.paint, 1, 0.5, 5), route(ID.test, 1.5, 0, 1)], 'Dedicated runner cell — no longer queues at the 5-axis monument.'),
      node(ID.bespoke, 'Bespoke Back-End Systems', 'bespoke', [4, 2], 'Systems Integration', 'End item · 1/yr engineered-to-order', 1,
        { total: 110, exec: 95, va: 850, rty: 92, bn: 'Systems Integration Bay', util: 88 }, [],
        [route(ID.test, 220, 0, 1)], 'Pulls generic modules from the module store; ~6 month programme.'),
    ],
    stores: [
      store('s_child_runner', 'Child Parts Supermarket → Runner', 'supermarket', [ID.child, ID.runner], 90, { qtyPer: 4 }),
      store('s_child_sub', 'Child Parts Supermarket → Machining', 'supermarket', [ID.child, ID.sub], 120, { qtyPer: 3 }),
      store('s_sub_sa', 'Sub-Component Supermarket', 'supermarket', [ID.sub, ID.sa], 16, { qtyPer: 6, safetyDays: 2, demandCv: 0.4 }),
      store('s_harness_runner', 'Harness Kit Supermarket', 'supermarket', [ID.harness, ID.runner], 30),
      store('s_sa_mod', 'Module Kit Store', 'store', [ID.sa, ID.mod], 6, { qtyPer: 2, safetyDays: 3, demandCv: 0.5 }),
      store('s_mod_bespoke', 'Generic Module Store', 'store', [ID.mod, ID.bespoke], 1, { qtyPer: 4, safetyDays: 10, demandCv: 0.5, lotSize: 1 }),
    ],
    conwip: [
      conwip('cw_runner', 'Runner Line CONWIP', ID.runner, 5, 4, 's_child_runner'),
      conwip('cw_modules', 'Module Project-Bay CONWIP', ID.mod, 3, 1, 's_sa_mod'),
    ],
    cells: [cell(ID.machining, '5-Axis Machining Monument', 16), cell(ID.paint, 'Paint & Powder Coat Line', 16), cell(ID.test, 'Test & Commissioning Bay', 12)],
    polca: [polca('pl_mach_paint', ID.machining, ID.paint, 4), polca('pl_paint_test', ID.paint, ID.test, 10)],
  };
}
