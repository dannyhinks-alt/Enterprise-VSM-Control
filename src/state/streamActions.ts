/** Import / refresh Lean-VSM streams into the store — shared by the menus and the Inspector. */
import type { MacroStore } from './useMacroStore';
import { nodesFromFile, parseVsmText, applyRollup } from '../engine/vsmImport';
import { addNode, freeRow, updateNode } from '../engine/ops';
import { uid } from '../engine/math';
import { pickVsmFiles, refreshVsmFile, rememberStreamHandle } from './fileIO';

/** Import one or many .vsm.json files: each becomes ONE macro box in BOTH states. */
export async function importStreams(store: MacroStore): Promise<void> {
  const picked = await pickVsmFiles(true);
  if (!picked.length) return;
  const parsed = picked.map((f) => ({ f, lv: parseVsmText(f.text), id: uid('stream') }));
  const good = parsed.filter((x) => x.lv);
  const bad = parsed.filter((x) => !x.lv).map((x) => x.f.fileName);
  if (good.length) {
    store.commitProject((p) => {
      let next = p;
      for (const g of good) {
        const col = 1;
        const row = Math.max(freeRow(next.current, col), freeRow(next.future, col));
        const { current, future } = nodesFromFile(g.lv!, g.f.fileName, { col, row }, next.current.workingDaysPerYear, g.id);
        next = { ...next, current: addNode(next.current, current), future: addNode(next.future, future) };
      }
      return next;
    });
    good.forEach((g) => rememberStreamHandle(g.id, g.f.handle));
    store.notify(`Rolled up ${good.length} stream${good.length > 1 ? 's' : ''} — one macro box each.`, 'good');
    store.select({ kind: 'node', id: good[good.length - 1].id, state: store.editKey });
  }
  if (bad.length) store.notify(`Not a Lean-VSM .vsm.json: ${bad.join(', ')}`, 'bad');
}

/** 1-click Re-Import / Refresh: re-roll the file into this node in both states, keeping links & placement. */
export async function refreshStream(store: MacroStore, nodeId: string): Promise<void> {
  const picked = await refreshVsmFile(nodeId);
  if (!picked) return;
  const lv = parseVsmText(picked.text);
  if (!lv) {
    store.notify(`${picked.fileName} is not a Lean-VSM .vsm.json export.`, 'bad');
    return;
  }
  store.commitProject((p) => {
    const upd = (key: 'current' | 'future') => {
      const n = p[key].nodes.find((x) => x.id === nodeId);
      return n ? updateNode(p[key], nodeId, applyRollup(n, lv, picked.fileName, key, p[key].workingDaysPerYear)) : p[key];
    };
    return { ...p, current: upd('current'), future: upd('future') };
  });
  store.notify(`Refreshed from ${picked.fileName} — the whole macro map has recalculated.`, 'good');
}
