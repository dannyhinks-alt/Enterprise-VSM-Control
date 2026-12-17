import { useMemo, useState } from 'react';
import { Modal } from '../ui/Modal';
import { STREAM_CARDS } from '../../content/kpiCards';
import { CONTROL_CARDS } from '../../content/kpiCardsControl';
import type { KpiCard } from '../../content/citations';

const ALL: KpiCard[] = [...STREAM_CARDS, ...CONTROL_CARDS];
const GROUPS = ['All', ...new Set(ALL.map((c) => c.group))];

function Card({ c }: { c: KpiCard }) {
  return (
    <article className="rounded-xl border border-slate-200 p-3.5" data-testid="kpi-card">
      <div className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-400">{c.group}</div>
      <h3 className="text-[14px] font-semibold text-slate-900">{c.title}</h3>
      <dl className="mt-2 space-y-1.5 text-[12px] leading-snug">
        <div><dt className="font-semibold text-slate-800">What it is</dt><dd className="text-slate-700">{c.what}</dd></div>
        <div><dt className="font-semibold text-slate-800">Formula</dt><dd className="rounded bg-slate-50 px-2 py-1 font-mono text-[11px] text-slate-800">{c.formula}</dd></div>
        <div><dt className="font-semibold text-emerald-700">When to use</dt><dd className="text-slate-700">{c.whenUse}</dd></div>
        <div><dt className="font-semibold text-red-700">When NOT to use (common traps)</dt><dd className="text-slate-700">{c.whenNot}</dd></div>
        <div><dt className="font-semibold text-slate-500">Citations</dt><dd className="text-[11px] italic text-slate-500">{c.cites.join(' · ')}</dd></div>
      </dl>
    </article>
  );
}

/** World-class KPI & Control Guide: structured cards with formula, when / when-not and citations. */
export function KpiGuide({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('All');
  const cards = useMemo(() => {
    const t = q.trim().toLowerCase();
    return ALL.filter((c) => (group === 'All' || c.group === group) && (!t || `${c.title} ${c.what} ${c.formula}`.toLowerCase().includes(t)));
  }, [q, group]);
  return (
    <Modal title="KPI & Control Guide" subtitle="Every metric and control on the macro map — what it is, how it is calculated, when to trust it" onClose={onClose} wide testId="kpi-modal">
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search metrics, e.g. Little's Law" aria-label="Search KPI cards" className="h-9 w-full rounded-lg border border-slate-200 px-3 text-[12.5px] sm:max-w-xs" />
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto" role="group" aria-label="Filter by group">
          {GROUPS.map((g) => (
            <button key={g} type="button" aria-pressed={group === g} onClick={() => setGroup(g)} data-tip={`Show ${g === 'All' ? 'every card' : `${g} cards`}`} className={`touch-target h-8 shrink-0 whitespace-nowrap rounded-full px-3 text-[11.5px] font-semibold ${group === g ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
              {g}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {cards.map((c) => <Card key={c.id} c={c} />)}
      </div>
      {cards.length === 0 && <p className="text-[12.5px] text-slate-500">No cards match “{q}”.</p>}
    </Modal>
  );
}
