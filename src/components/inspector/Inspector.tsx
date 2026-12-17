import { useEffect, useState } from 'react';
import { useMacro } from '../../state/MacroContext';
import { NodeInspector } from './NodeInspector';
import { StoreInspector } from './StoreInspector';
import { CellInspector, ConwipInspector, PolcaInspector } from './LoopInspectors';
import { SettingsInspector } from './SettingsInspector';

export function useIsNarrow(): boolean {
  const q = '(max-width: 767px)';
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return narrow;
}

const KIND_LABEL = { node: 'Macro Stream', store: 'Store / Supermarket', conwip: 'CONWIP Trolley Loop', polca: 'POLCA Card Loop', cell: 'Shared Cell', settings: 'Map Settings' } as const;

/**
 * Renders NOTHING when nothing is selected (the canvas keeps 100% width).
 * Desktop: right-hand panel. Narrow (< 768px): bottom sheet.
 */
export function Inspector() {
  const { selection, select, project } = useMacro();
  const narrow = useIsNarrow();
  if (!selection) return null;
  const s = project[selection.state];
  const exists =
    selection.kind === 'settings' ||
    (selection.kind === 'node' && s.nodes.some((n) => n.id === selection.id)) ||
    (selection.kind === 'store' && s.stores.some((n) => n.id === selection.id)) ||
    (selection.kind === 'conwip' && s.conwip.some((n) => n.id === selection.id)) ||
    (selection.kind === 'polca' && s.polca.some((n) => n.id === selection.id)) ||
    (selection.kind === 'cell' && s.cells.some((n) => n.id === selection.id));
  if (!exists) return null;

  const body = (
    <>
      <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-slate-100 bg-white px-4 py-2.5">
        <div className="min-w-0">
          <div className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-400">
            {KIND_LABEL[selection.kind]} · {selection.state === 'current' ? 'Current State' : 'Future State'}
          </div>
        </div>
        <button type="button" onClick={() => select(null)} aria-label="Close inspector" className="touch-target h-8 w-8 rounded-lg text-slate-500 hover:bg-slate-100">✕</button>
      </div>
      {selection.kind === 'node' && <NodeInspector id={selection.id} k={selection.state} />}
      {selection.kind === 'store' && <StoreInspector id={selection.id} k={selection.state} />}
      {selection.kind === 'conwip' && <ConwipInspector id={selection.id} k={selection.state} />}
      {selection.kind === 'polca' && <PolcaInspector id={selection.id} k={selection.state} />}
      {selection.kind === 'cell' && <CellInspector id={selection.id} k={selection.state} />}
      {selection.kind === 'settings' && <SettingsInspector k={selection.state} />}
    </>
  );

  if (narrow) {
    return (
      <div className="fixed inset-x-0 bottom-0 z-40 max-h-[75vh] animate-rise overflow-y-auto rounded-t-2xl border-t border-slate-200 bg-white shadow-pop" data-testid="inspector" role="dialog" aria-label="Inspector">
        <div className="mx-auto mt-1.5 h-1 w-10 rounded-full bg-slate-300" />
        {body}
      </div>
    );
  }
  return (
    <aside className="w-[360px] shrink-0 animate-fade-in overflow-y-auto border-l border-slate-200 bg-white" data-testid="inspector" aria-label="Inspector">
      {body}
    </aside>
  );
}
