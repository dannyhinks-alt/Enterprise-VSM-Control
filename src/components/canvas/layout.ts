/** Canvas geometry (UI-only): grid placement, link routing, band positions. */
import type { MacroNode, MacroState } from '../../engine/types';

export const G = {
  COL_W: 310,
  ROW_H: 292,
  BOX_W: 232,
  PROC_H: 76,
  DATA_H: 150,
  MX: 48,
  MY: 64,
  CELL_W: 220,
  CELL_H: 96,
  CELL_GAP: 56,
  POLCA_DEPTH: 84,
  LADDER_HEAD: 40,
  LADDER_ROW: 112,
} as const;

export const nodeXY = (n: Pick<MacroNode, 'col' | 'row'>) => ({ x: G.MX + n.col * G.COL_W, y: G.MY + n.row * G.ROW_H });
export const cellX = (i: number) => G.MX + i * (G.CELL_W + G.CELL_GAP);

export interface MapGeometry {
  width: number;
  height: number;
  cellsY: number;
  ladderY: number;
  hasCells: boolean;
}

export function mapGeometry(s: MacroState, terminals: number): MapGeometry {
  const cols = s.nodes.length ? Math.max(...s.nodes.map((n) => n.col)) + 1 : 3;
  const rows = s.nodes.length ? Math.max(...s.nodes.map((n) => n.row)) + 1 : 1;
  const hasCells = s.cells.length > 0;
  const cellsY = G.MY + rows * G.ROW_H + 8;
  const ladderY = cellsY + (hasCells ? G.CELL_H + (s.polca.length ? G.POLCA_DEPTH + 20 : 28) : 0);
  const width = Math.max(G.MX * 2 + cols * G.COL_W, G.MX * 2 + s.cells.length * (G.CELL_W + G.CELL_GAP), 980);
  const height = ladderY + G.LADDER_HEAD + Math.max(1, terminals) * G.LADDER_ROW + 24;
  return { width, height, cellsY, ladderY, hasCells };
}

export interface EdgeRoute {
  d: string;
  mid: { x: number; y: number };
}

/**
 * Adjacent-column links are smooth curves; a same-row link with nothing in
 * between is a straight run; anything else drops into the horizontal channel
 * under the upper of the two rows so it never cuts through a macro box.
 */
export function routeEdge(from: MacroNode, to: MacroNode, lane: number, all: MacroNode[] = []): EdgeRoute {
  const a = nodeXY(from);
  const b = nodeXY(to);
  const sx = a.x + G.BOX_W;
  const sy = a.y + G.PROC_H / 2;
  const tx = b.x;
  const ty = b.y + G.PROC_H / 2;
  if (to.col === from.col + 1) {
    const k = Math.max(40, (tx - sx) / 2);
    return { d: `M${sx},${sy} C${sx + k},${sy} ${tx - k},${ty} ${tx},${ty}`, mid: { x: (sx + tx) / 2, y: (sy + ty) / 2 } };
  }
  const blocked = all.some((n) => n.row === from.row && n.col > from.col && n.col < to.col);
  if (to.row === from.row && to.col > from.col && !blocked) {
    return { d: `M${sx},${sy} H${tx}`, mid: { x: (sx + tx) / 2, y: sy } };
  }
  const row = Math.min(from.row, to.row);
  const ch = G.MY + row * G.ROW_H + G.PROC_H + G.DATA_H + 24 + (lane % 4) * 9;
  const x1 = sx + 14 + (lane % 3) * 6;
  const x2 = tx - 14 - (lane % 3) * 6;
  return { d: `M${sx},${sy} H${x1} V${ch} H${x2} V${ty} H${tx}`, mid: { x: (x1 + x2) / 2, y: ch } };
}
