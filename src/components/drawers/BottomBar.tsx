import { useState } from 'react';
import { TIP } from '../../content/tips';
import { useMacro } from '../../state/MacroContext';
import { ExecutiveSummary } from './ExecutiveSummary';
import { StoreSizingTable } from './StoreSizingTable';
import { CellLoadPanel } from './CellLoadPanel';
import { SwimlanesPanel } from './SwimlanesPanel';

type DrawerId = 'exec' | 'stores' | 'cells' | 'swim';
const DRAWERS: { id: DrawerId; label: string; short: string }[] = [
  { id: 'exec', label: 'Executive Macro Delta & Benefit Summary', short: 'Executive Delta' },
  { id: 'stores', label: 'Store & Supermarket Sizing Table', short: 'Store Sizing' },
  { id: 'cells', label: 'Shared Multi-Route Cell Load', short: 'Cell Load' },
  { id: 'swim', label: 'Cross-Functional Swimlanes', short: 'Swimlanes' },
];

/** Secondary analytics stay COLLAPSED by default so the canvas keeps 85%+ of the screen. */
export function BottomBar() {
  const [open, setOpen] = useState<DrawerId | null>(null);
  const { view } = useMacro();
  const key = view === 'current' ? 'current' : 'future';
  return (
    <footer className="shrink-0 border-t border-slate-200 bg-white" data-testid="bottombar">
      {open && (
        <div className="max-h-[42vh] animate-rise overflow-auto border-b border-slate-100 px-3 py-3 sm:px-4" data-testid={`drawer-${open}`}>
          {open === 'exec' && <ExecutiveSummary />}
          {open === 'stores' && <StoreSizingTable k={key} />}
          {open === 'cells' && <CellLoadPanel k={key} />}
          {open === 'swim' && <SwimlanesPanel k={key} />}
        </div>
      )}
      <nav className="no-scrollbar flex items-center gap-1.5 overflow-x-auto px-2 py-1.5" aria-label="Analytics drawers">
        {DRAWERS.map((d) => (
          <button
            key={d.id}
            type="button"
            aria-pressed={open === d.id}
            aria-expanded={open === d.id}
            data-tip={`${d.label} — ${TIP.drawer}`}
            data-testid={`toggle-${d.id}`}
            onClick={() => setOpen(open === d.id ? null : d.id)}
            className={`touch-target h-8 shrink-0 whitespace-nowrap rounded-md px-2.5 text-[12px] font-semibold ${open === d.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            <span className="sm:hidden">{d.short}</span>
            <span className="hidden sm:inline">{d.label}</span>
            <span aria-hidden className="ml-1 text-[10px] opacity-60">{open === d.id ? '▾' : '▴'}</span>
          </button>
        ))}
      </nav>
    </footer>
  );
}
