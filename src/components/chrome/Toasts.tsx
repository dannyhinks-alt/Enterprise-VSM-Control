import { useMacro } from '../../state/MacroContext';

export function Toasts() {
  const { toasts } = useMacro();
  return (
    <div className="pointer-events-none fixed inset-x-0 top-14 z-[80] flex flex-col items-center gap-2 px-3" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`max-w-md animate-fade-in rounded-lg px-3 py-2 text-[12.5px] font-medium shadow-pop ${t.tone === 'bad' ? 'bg-red-600 text-white' : t.tone === 'good' ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-white'}`}
        >
          {t.text}
        </div>
      ))}
    </div>
  );
}
