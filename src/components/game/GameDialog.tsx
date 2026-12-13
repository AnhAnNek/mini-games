'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X, type LucideIcon } from 'lucide-react';

export function GameDialog({
  title, description, icon: Icon, closeLabel, onClose, actions,
}: { title: string; description?: string; icon: LucideIcon; closeLabel: string; onClose: () => void; actions: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  return (
    <dialog
      ref={dialog} aria-labelledby={`${id}-title`} aria-describedby={description ? `${id}-note` : undefined}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      className="game-surface fixed inset-0 m-auto w-[min(calc(100%-32px),26rem)] max-w-full p-4 text-[var(--text-primary)] backdrop:bg-slate-950/60 sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="grid size-11 place-items-center rounded-lg bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
          <Icon size={21} aria-hidden="true" />
        </span>
        <button type="button" aria-label={closeLabel} onClick={onClose} className="game-icon-button"><X size={18} aria-hidden="true" /></button>
      </div>
      <h2 id={`${id}-title`} className="mt-3 text-2xl font-bold tracking-tight">{title}</h2>
      {description && <p id={`${id}-note`} className="mt-2 text-sm text-[var(--text-muted)]">{description}</p>}
      <div className="mt-6 flex flex-wrap gap-2">{actions}</div>
    </dialog>
  );
}
