import type { ViewMode } from '../../engine/types';
import { useMacro } from '../../state/MacroContext';
import { TIP } from '../../content/tips';
import { Dropdown } from '../ui/Dropdown';
import { AddMenu, ClearMenu, FileMenu, TemplatesMenu } from './Menus';

interface Props {
  zoom: number;
  onZoom: (z: number) => void;
  onGuide: () => void;
  onKpi: () => void;
  onConflict: () => void;
}

export const ZOOM_MIN = 0.25;
export const ZOOM_MAX = 1.5;
export const clampZoom = (z: number) => Math.round(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z)) * 100) / 100;

const VIEWS: { v: ViewMode; label: string; tip: string }[] = [
  { v: 'current', label: 'Current State', tip: TIP.viewCurrent },
  { v: 'future', label: 'Future State', tip: TIP.viewFuture },
  { v: 'split', label: 'Split Diff', tip: TIP.viewSplit },
];

const iconBtn = 'touch-target inline-flex h-8 min-w-8 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white px-2 text-[13px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-35';

function Conflicts() {
  const { analysis, view, select } = useMacro();
  const key = view === 'current' ? 'current' : 'future';
  const list = analysis[key].conflicts;
  const red = list.filter((c) => c.severity === 'red').length;
  const amber = list.length - red;
  return (
    <Dropdown
      testId="menu-conflicts"
      tip={TIP.conflicts}
      width={340}
      label={
        <span className="flex items-center gap-1.5 tnum">
          <span className={`rounded-full px-1.5 text-[11px] font-bold ${red ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-400'}`}>{red}</span>
          <span className={`rounded-full px-1.5 text-[11px] font-bold ${amber ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-400'}`}>{amber}</span>
          <span className="hidden xl:inline">Conflicts</span>
        </span>
      }
    >
      {(close) =>
        list.length === 0 ? (
          <p className="p-3 text-[12.5px] text-emerald-700">✓ No starvation, excess WIP or overload conflicts in the {key} state.</p>
        ) : (
          list.map((c) => (
            <button
              key={c.id}
              type="button"
              className="touch-target flex w-full flex-col items-start rounded-lg px-2.5 py-2 text-left hover:bg-slate-50"
              onClick={() => (close(), select({ kind: c.targetKind, id: c.targetId, state: key }))}
            >
              <span className={`text-[12px] font-semibold ${c.severity === 'red' ? 'text-red-700' : 'text-amber-700'}`}>{c.label}</span>
              <span className="text-[11px] leading-snug text-slate-500">{c.detail}</span>
            </button>
          ))
        )
      }
    </Dropdown>
  );
}

/** Horizontally scrollable header; every dropdown panel is viewport-fixed so it is never clipped. */
export function TopBar({ zoom, onZoom, onGuide, onKpi, onConflict }: Props) {
  const { view, setView, undo, redo, canUndo, canRedo, fileName } = useMacro();
  return (
    <header className="no-scrollbar flex h-12 shrink-0 items-center gap-1.5 overflow-x-auto border-b border-slate-200 bg-white px-2 sm:px-3" data-testid="topbar">
      <div className="mr-1 flex shrink-0 items-center gap-2" title={fileName ?? 'Unsaved enterprise map'}>
        <div className="grid h-7 w-7 place-items-center rounded-md bg-slate-900 text-[11px] font-black text-white">EV</div>
        <div className="hidden leading-tight 2xl:block">
          <div className="text-[12.5px] font-semibold text-slate-900">Enterprise-VSM-Control</div>
          <div className="max-w-40 truncate text-[10.5px] text-slate-500">{fileName ?? 'Macro VSM & Factory Control'}</div>
        </div>
      </div>
      <FileMenu onConflict={onConflict} />
      <AddMenu />
      <TemplatesMenu />
      <ClearMenu />
      <button type="button" className={iconBtn} onClick={undo} disabled={!canUndo} aria-label="Undo" data-tip={TIP.undo}>↶</button>
      <button type="button" className={iconBtn} onClick={redo} disabled={!canRedo} aria-label="Redo" data-tip={TIP.redo}>↷</button>
      <div role="group" aria-label="State view" className="ml-1 flex shrink-0 rounded-lg bg-slate-100 p-0.5" data-testid="view-slicer">
        {VIEWS.map((x) => (
          <button
            key={x.v}
            type="button"
            aria-pressed={view === x.v}
            data-tip={x.tip}
            onClick={() => setView(x.v)}
            className={`touch-target h-7 whitespace-nowrap rounded-md px-2.5 text-[12px] font-semibold ${view === x.v ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
          >
            {x.label}
          </button>
        ))}
      </div>
      <div className="flex shrink-0 items-center gap-1" role="group" aria-label="Zoom">
        <button type="button" className={iconBtn} aria-label="Zoom out" data-tip={TIP.zoomOut} disabled={zoom <= ZOOM_MIN} onClick={() => onZoom(clampZoom(zoom - 0.1))}>−</button>
        <span className="tnum w-11 text-center text-[12px] font-semibold text-slate-600" data-testid="zoom-level">{Math.round(zoom * 100)}%</span>
        <button type="button" className={iconBtn} aria-label="Zoom in" data-tip={TIP.zoomIn} disabled={zoom >= ZOOM_MAX} onClick={() => onZoom(clampZoom(zoom + 0.1))}>+</button>
      </div>
      <Conflicts />
      <div className="ml-auto flex shrink-0 items-center gap-1.5 pl-2">
        <button type="button" onClick={onGuide} data-tip={TIP.guide} data-testid="btn-guide" className="touch-target h-8 whitespace-nowrap rounded-md bg-slate-900 px-3 text-[12.5px] font-semibold text-white hover:bg-slate-700">
          ? Architecture &amp; Guide
        </button>
        <button type="button" onClick={onKpi} data-tip={TIP.kpiGuide} data-testid="btn-kpi" className="touch-target h-8 whitespace-nowrap rounded-md bg-emerald-600 px-3 text-[12.5px] font-semibold text-white hover:bg-emerald-700">
          KPI &amp; Control Guide
        </button>
      </div>
    </header>
  );
}
