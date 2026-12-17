/** File: Open / Save / Save As orchestration with the shared-folder conflict prompt. */
import type { MacroStore } from './useMacroStore';
import { openMacroFile, saveMacro, saveMacroAs } from './fileIO';
import { sampleLeanVsmProject } from '../engine/flagship/sampleStream';

export async function openProject(store: MacroStore): Promise<void> {
  const r = await openMacroFile();
  if (r === null) return;
  if (r === 'invalid') return store.notify('That file is not a .macro-vsm.json project. (To add a Lean-VSM stream, use + Add ▾ → Import.)', 'bad');
  store.replaceProject(r.project, r.fileName);
  store.notify(`Opened ${r.fileName}`, 'good');
}

/** Save in place; returns 'conflict' so the UI can ask "Overwrite or Save Copy As?". */
export async function saveProject(store: MacroStore, force = false): Promise<'conflict' | 'done'> {
  const r = await saveMacro(store.project, force);
  if (r === 'conflict') return 'conflict';
  if (r === 'saved') {
    store.notify(`Saved ${store.fileName ?? 'project'}`, 'good');
    return 'done';
  }
  if (r === 'no-handle') await saveProjectAs(store);
  return 'done';
}

export async function saveProjectAs(store: MacroStore, copy = false): Promise<void> {
  const suggested = copy && store.fileName ? store.fileName.replace(/(\.macro-vsm)?\.json$/i, ' (copy).macro-vsm.json') : undefined;
  const { result, fileName } = await saveMacroAs(store.project, suggested);
  if (result === 'saved' || result === 'downloaded') {
    store.setFileName(fileName ?? null);
    store.notify(result === 'saved' ? `Saved ${fileName}` : `Downloaded ${fileName}`, 'good');
  }
}

export function downloadSampleStream(): void {
  const text = JSON.stringify(sampleLeanVsmProject(), null, 2);
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'fabricated-frame-stream.vsm.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
