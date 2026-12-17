import { useEffect, useRef, useState } from 'react';
import { MacroProvider, useMacro } from './state/MacroContext';
import { openProject, saveProject, saveProjectAs } from './state/fileActions';
import { TopBar } from './components/chrome/TopBar';
import { SaveConflictDialog } from './components/chrome/SaveConflictDialog';
import { Toasts } from './components/chrome/Toasts';
import { MacroCanvas } from './components/canvas/MacroCanvas';
import { Inspector } from './components/inspector/Inspector';
import { BottomBar } from './components/drawers/BottomBar';
import { ArchitectureGuide } from './components/guide/ArchitectureGuide';
import { KpiGuide } from './components/guide/KpiGuide';
import { TooltipLayer } from './components/ui/TooltipLayer';

/** Smart default zoom: 65% on narrow screens (< 768px), 90% on desktop. */
const defaultZoom = () => (typeof window !== 'undefined' && window.innerWidth < 768 ? 0.65 : 0.9);

function Shell() {
  const store = useMacro();
  const [zoom, setZoom] = useState(defaultZoom);
  const [modal, setModal] = useState<'guide' | 'kpi' | null>(null);
  const [conflict, setConflict] = useState(false);
  const canvas = useRef<HTMLDivElement>(null);

  useEffect(() => {
    canvas.current?.scrollTo({ left: 0, top: 0 });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement | null)?.closest('input, textarea, select');
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveProject(store).then((r) => r === 'conflict' && setConflict(true));
      } else if (mod && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        openProject(store);
      } else if (!typing && mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) store.redo();
        else store.undo();
      } else if (!typing && mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        store.redo();
      } else if (e.key === 'Escape' && !modal && !conflict && !document.querySelector('[role="menu"]')) {
        store.select(null);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [store, modal, conflict]);

  return (
    <div className="flex h-full flex-col overflow-hidden bg-white" data-testid="app">
      <TopBar zoom={zoom} onZoom={setZoom} onGuide={() => setModal('guide')} onKpi={() => setModal('kpi')} onConflict={() => setConflict(true)} />
      <div className="flex min-h-0 flex-1">
        <MacroCanvas ref={canvas} zoom={zoom} />
        <Inspector />
      </div>
      <BottomBar />
      {modal === 'guide' && <ArchitectureGuide onClose={() => setModal(null)} />}
      {modal === 'kpi' && <KpiGuide onClose={() => setModal(null)} />}
      {conflict && (
        <SaveConflictDialog
          fileName={store.fileName}
          onCancel={() => setConflict(false)}
          onOverwrite={() => {
            setConflict(false);
            saveProject(store, true);
          }}
          onSaveCopy={() => {
            setConflict(false);
            saveProjectAs(store, true);
          }}
        />
      )}
      <Toasts />
      <TooltipLayer />
    </div>
  );
}

export default function App() {
  return (
    <MacroProvider>
      <Shell />
    </MacroProvider>
  );
}
