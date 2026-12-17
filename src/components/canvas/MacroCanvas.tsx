import { forwardRef } from 'react';
import { useMacro } from '../../state/MacroContext';
import { MapView, useMapSize } from './MapView';

const BAND_H = 34;

function Band({ text, tone }: { text: string; tone: 'slate' | 'emerald' }) {
  return (
    <div
      className={`sticky left-0 flex items-center px-12 text-[11px] font-bold uppercase tracking-widest ${tone === 'emerald' ? 'text-emerald-700' : 'text-slate-500'}`}
      style={{ height: BAND_H }}
    >
      {text}
    </div>
  );
}

/**
 * Full-width scroll + zoom host. The SAME scroll element is kept across
 * Current / Future / Split Diff, so the user's zoom and scroll position are
 * preserved when switching views.
 */
export const MacroCanvas = forwardRef<HTMLDivElement, { zoom: number }>(function MacroCanvas({ zoom }, ref) {
  const { view, select } = useMacro();
  const cur = useMapSize('current');
  const fut = useMapSize('future');
  const split = view === 'split';
  const single = view === 'future' ? fut : cur;
  const w = split ? Math.max(cur.width, fut.width) : single.width;
  const h = split ? cur.height + fut.height + BAND_H * 2 : single.height + BAND_H;

  return (
    <div ref={ref} className="vsm-paper relative min-h-0 min-w-0 flex-1 overflow-auto" data-testid="canvas" onClick={() => select(null)}>
      <div style={{ width: w * zoom, height: h * zoom }} className="relative">
        <div className="absolute left-0 top-0 origin-top-left" style={{ width: w, transform: `scale(${zoom})` }}>
          {split ? (
            <>
              <Band text="Current State" tone="slate" />
              <MapView stateKey="current" diff={false} />
              <div className="border-t-2 border-dashed border-slate-300" />
              <Band text="Future State · Δ vs Current" tone="emerald" />
              <MapView stateKey="future" diff />
            </>
          ) : (
            <>
              <Band text={view === 'future' ? 'Future State' : 'Current State'} tone={view === 'future' ? 'emerald' : 'slate'} />
              <MapView stateKey={view === 'future' ? 'future' : 'current'} diff={false} />
            </>
          )}
        </div>
      </div>
    </div>
  );
});
