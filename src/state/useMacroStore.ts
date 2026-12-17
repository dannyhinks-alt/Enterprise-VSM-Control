/**
 * The single app store: an undoable MacroProject plus view / selection / file
 * state. Every edit goes through `commit`, so the live ripple (analyseMacro)
 * recalculates the whole enterprise on each change via useMemo.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { MacroProject, MacroState, Selection, StateKey, ViewMode } from '../engine/types';
import { analyseMacro } from '../engine/macroEngine';
import { flagshipProject } from '../engine/flagship';
import { initHistory, pushHistory, redo as redoH, undo as undoH, type History } from '../engine/history';
import { mapState } from '../engine/ops';
import { parseMacroText, serialiseProject } from '../engine/persistence';

const KEY = 'enterprise-vsm-control:project:v1';
const COALESCE_MS = 900;

export interface Toast {
  id: number;
  text: string;
  tone: 'info' | 'good' | 'bad';
}

function loadLocal(): MacroProject | null {
  try {
    const t = localStorage.getItem(KEY);
    return t ? parseMacroText(t) : null;
  } catch {
    return null;
  }
}

export function useMacroStoreImpl() {
  const [hist, setHist] = useState<History<MacroProject>>(() => initHistory(loadLocal() ?? flagshipProject()));
  const [view, setView] = useState<ViewMode>('current');
  const [selection, setSelection] = useState<Selection | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const last = useRef<{ tag: string; at: number } | null>(null);
  const project = hist.present;

  const analysis = useMemo(() => ({ current: analyseMacro(project.current), future: analyseMacro(project.future) }), [project]);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, serialiseProject(project));
    } catch {
      /* storage disabled — keep working in memory */
    }
  }, [project]);

  const editKey: StateKey = view === 'split' ? 'future' : view;

  /** Apply a project transform. Edits sharing a `tag` within 0.9 s coalesce into ONE undo step. */
  const commitProject = useCallback((fn: (p: MacroProject) => MacroProject, tag?: string) => {
    const now = Date.now();
    const coalesce = !!tag && last.current?.tag === tag && now - last.current.at < COALESCE_MS;
    last.current = tag ? { tag, at: now } : null;
    setHist((h) => {
      const next = fn(h.present);
      if (next === h.present) return h;
      return coalesce ? { ...h, present: next } : pushHistory(h, next);
    });
  }, []);

  const commit = useCallback(
    (key: StateKey, fn: (s: MacroState) => MacroState, tag?: string) => commitProject((p) => mapState(p, key, fn), tag ? `${key}:${tag}` : undefined),
    [commitProject],
  );

  const notify = useCallback((text: string, tone: Toast['tone'] = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  const replaceProject = useCallback((p: MacroProject, name: string | null = null) => {
    last.current = null;
    setHist((h) => pushHistory(h, p));
    setSelection(null);
    setFileName(name);
  }, []);

  const undo = useCallback(() => {
    last.current = null;
    setHist(undoH);
  }, []);
  const redo = useCallback(() => {
    last.current = null;
    setHist(redoH);
  }, []);

  return {
    project,
    analysis,
    view,
    setView,
    editKey,
    selection,
    select: setSelection,
    fileName,
    setFileName,
    commit,
    commitProject,
    replaceProject,
    undo,
    redo,
    canUndo: hist.past.length > 0,
    canRedo: hist.future.length > 0,
    toasts,
    notify,
  };
}

export type MacroStore = ReturnType<typeof useMacroStoreImpl>;
