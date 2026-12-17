/**
 * Browser file I/O. `.macro-vsm.json` projects use the File System Access API
 * where available: the handle is retained so Save overwrites in place, and
 * `file.lastModified` is checked first so an edit made by a colleague in a
 * shared folder is never silently clobbered ('conflict' → Overwrite or Save
 * Copy As?). Elsewhere (Safari, Firefox, file://) it falls back to a classic
 * <input type=file> + download.
 */
import type { MacroProject } from '../engine/types';
import { parseMacroText, projectFileName, serialiseProject } from '../engine/persistence';

interface FsWritable {
  write(d: string): Promise<void>;
  close(): Promise<void>;
}
export interface FsHandle {
  name: string;
  getFile(): Promise<File>;
  createWritable(): Promise<FsWritable>;
}
type Picker<T> = (opts: unknown) => Promise<T>;
type Win = { showOpenFilePicker?: Picker<FsHandle[]>; showSaveFilePicker?: Picker<FsHandle> };
const w = (): Win => window as unknown as Win;

const MACRO_TYPES = [{ description: 'Enterprise macro VSM', accept: { 'application/json': ['.json'] } }];
const VSM_TYPES = [{ description: 'Lean-VSM stream', accept: { 'application/json': ['.json'] } }];

let active: FsHandle | null = null;
let activeModified: number | null = null;
const streamHandles = new Map<string, FsHandle>();

const aborted = (e: unknown) => e instanceof DOMException && e.name === 'AbortError';

/** Classic hidden <input type=file> picker (works on file:// and mobile). */
function pickWithInput(multiple: boolean): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.multiple = multiple;
    input.onchange = () => resolve(Array.from(input.files ?? []));
    input.addEventListener('cancel', () => resolve([]));
    input.click();
  });
}

export type OpenResult = { project: MacroProject; fileName: string } | 'invalid' | null;

export async function openMacroFile(): Promise<OpenResult> {
  const open = w().showOpenFilePicker;
  if (open) {
    try {
      const [h] = await open({ types: MACRO_TYPES, multiple: false });
      if (!h) return null;
      const file = await h.getFile();
      const project = parseMacroText(await file.text());
      if (!project) return 'invalid';
      active = h;
      activeModified = file.lastModified;
      return { project, fileName: h.name };
    } catch (e) {
      if (aborted(e)) return null;
    }
  }
  const [file] = await pickWithInput(false);
  if (!file) return null;
  active = null;
  activeModified = null;
  const project = parseMacroText(await file.text());
  return project ? { project, fileName: file.name } : 'invalid';
}

export type SaveResult = 'saved' | 'downloaded' | 'conflict' | 'cancelled' | 'no-handle';

/** Save in place to the linked file; 'conflict' if it changed on disk since we last read / wrote it. */
export async function saveMacro(p: MacroProject, force = false): Promise<SaveResult> {
  if (!active) return 'no-handle';
  try {
    const file = await active.getFile();
    if (!force && activeModified !== null && file.lastModified !== activeModified) return 'conflict';
    const out = await active.createWritable();
    await out.write(serialiseProject(p));
    await out.close();
    activeModified = (await active.getFile()).lastModified;
    return 'saved';
  } catch (e) {
    return aborted(e) ? 'cancelled' : 'no-handle';
  }
}

function download(text: string, name: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/** Save As / Save Copy As — picker where supported (and re-links the handle), else a download. */
export async function saveMacroAs(p: MacroProject, suggested?: string): Promise<{ result: SaveResult; fileName?: string }> {
  const name = suggested ?? projectFileName(p);
  const save = w().showSaveFilePicker;
  if (save) {
    try {
      const h = await save({ suggestedName: name, types: MACRO_TYPES });
      const out = await h.createWritable();
      await out.write(serialiseProject(p));
      await out.close();
      active = h;
      activeModified = (await h.getFile()).lastModified;
      return { result: 'saved', fileName: h.name };
    } catch (e) {
      if (aborted(e)) return { result: 'cancelled' };
    }
  }
  download(serialiseProject(p), name);
  return { result: 'downloaded', fileName: name };
}

export const hasLinkedFile = (): boolean => active !== null;
export const forgetLinkedFile = (): void => {
  active = null;
  activeModified = null;
};

export interface PickedStream {
  fileName: string;
  text: string;
  handle: FsHandle | null;
}

/** Pick one or many Lean-VSM .vsm.json files. */
export async function pickVsmFiles(multiple = true): Promise<PickedStream[]> {
  const open = w().showOpenFilePicker;
  if (open) {
    try {
      const hs = await open({ types: VSM_TYPES, multiple });
      return Promise.all(hs.map(async (h) => ({ fileName: h.name, text: await (await h.getFile()).text(), handle: h })));
    } catch (e) {
      if (aborted(e)) return [];
    }
  }
  const files = await pickWithInput(multiple);
  return Promise.all(files.map(async (f) => ({ fileName: f.name, text: await f.text(), handle: null })));
}

export function rememberStreamHandle(nodeId: string, handle: FsHandle | null): void {
  if (handle) streamHandles.set(nodeId, handle);
}

/** 1-click refresh: re-read the retained handle silently, else ask for the file again. */
export async function refreshVsmFile(nodeId: string): Promise<PickedStream | null> {
  const h = streamHandles.get(nodeId);
  if (h) {
    try {
      return { fileName: h.name, text: await (await h.getFile()).text(), handle: h };
    } catch {
      streamHandles.delete(nodeId);
    }
  }
  const [picked] = await pickVsmFiles(false);
  if (picked) rememberStreamHandle(nodeId, picked.handle);
  return picked ?? null;
}
