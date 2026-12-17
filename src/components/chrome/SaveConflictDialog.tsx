import { Modal } from '../ui/Modal';

interface Props {
  fileName: string | null;
  onOverwrite: () => void;
  onSaveCopy: () => void;
  onCancel: () => void;
}

/** Shared-folder protection: the file changed on disk since we opened / last saved it. */
export function SaveConflictDialog({ fileName, onOverwrite, onSaveCopy, onCancel }: Props) {
  return (
    <Modal title="Overwrite or Save Copy As?" subtitle={fileName ?? undefined} onClose={onCancel} testId="save-conflict">
      <p className="text-[13px] leading-relaxed text-slate-700">
        <b>{fileName ?? 'This file'}</b> was modified by someone else (or another tab) after you opened it. Overwriting will replace their changes with yours.
      </p>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onCancel} className="touch-target h-9 rounded-lg border border-slate-200 px-3 text-[12.5px] font-semibold text-slate-700">Cancel</button>
        <button type="button" onClick={onSaveCopy} className="touch-target h-9 rounded-lg bg-slate-900 px-3 text-[12.5px] font-semibold text-white">Save Copy As…</button>
        <button type="button" onClick={onOverwrite} className="touch-target h-9 rounded-lg bg-red-600 px-3 text-[12.5px] font-semibold text-white">Overwrite</button>
      </div>
    </Modal>
  );
}
