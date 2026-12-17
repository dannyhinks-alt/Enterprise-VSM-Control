import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { COACHING, HOTSPOTS, LEGEND } from '../../content/guideContent';
import { Badge } from '../ui/Badge';
import { GuideSchematic } from './GuideSchematic';

type Tab = 'schematic' | 'legend' | 'coach';
const TABS: { id: Tab; label: string }[] = [
  { id: 'schematic', label: 'How it fits together' },
  { id: 'legend', label: 'What is this map telling me?' },
  { id: 'coach', label: 'Step-by-step coaching' },
];

/** Architecture & Schematic Guide — written for someone who has never seen a VSM, CONWIP trolley or POLCA card. */
export function ArchitectureGuide({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<Tab>('schematic');
  const [hot, setHot] = useState(HOTSPOTS[0].id);
  const spot = HOTSPOTS.find((h) => h.id === hot) ?? HOTSPOTS[0];
  return (
    <Modal title="Architecture & Schematic Guide" subtitle="How Lean-VSM streams roll up into one enterprise control map" onClose={onClose} wide testId="guide-modal">
      <div className="mb-4 flex flex-wrap gap-1.5" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            aria-pressed={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`touch-target h-8 rounded-full px-3 text-[12px] font-semibold ${tab === t.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'schematic' && (
        <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <div className="rounded-xl border border-slate-100 p-2">
            <GuideSchematic active={hot} onPick={setHot} />
            <p className="mt-1 text-center text-[11px] text-slate-400">Tap any part of the picture to learn what it does.</p>
          </div>
          <div>
            <div className="rounded-xl bg-slate-50 p-4" aria-live="polite">
              <h3 className="text-[14px] font-semibold text-slate-900">{spot.title}</h3>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-700">{spot.body}</p>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {HOTSPOTS.map((h) => (
                <button key={h.id} type="button" aria-pressed={hot === h.id} onClick={() => setHot(h.id)} className={`touch-target rounded-full px-2.5 py-1 text-[11px] font-medium ${hot === h.id ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}>
                  {h.title}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'legend' && (
        <div className="grid gap-2 sm:grid-cols-2">
          {LEGEND.map((l) => (
            <div key={l.name} className="rounded-xl border border-slate-100 p-3">
              <div className="flex items-center gap-2">
                <Badge tone={l.tone}>{l.symbol}</Badge>
                <span className="text-[12.5px] font-semibold text-slate-900">{l.name}</span>
              </div>
              <p className="mt-1.5 text-[12px] leading-snug text-slate-700">{l.meaning}</p>
              <p className="mt-1 text-[11.5px] leading-snug text-emerald-700">→ {l.action}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'coach' && (
        <ol className="space-y-2.5">
          {COACHING.map((c, i) => (
            <li key={c.title} className="flex gap-3 rounded-xl border border-slate-100 p-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald-600 text-[12px] font-bold text-white">{i + 1}</span>
              <div>
                <div className="text-[13px] font-semibold text-slate-900">{c.title}</div>
                <p className="mt-0.5 text-[12px] leading-relaxed text-slate-700">{c.body}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Modal>
  );
}
