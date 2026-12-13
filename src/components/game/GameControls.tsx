'use client';

import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export function GameControls({ children, label }: { children: ReactNode; label: string }) {
  return <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1.5 p-2 sm:gap-2 sm:px-3">{children}</div>;
}

export function GameAction({
  icon: Icon, label, onClick, disabled, pressed, danger,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  pressed?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label} aria-pressed={pressed}
      className={`game-icon-button touch-manipulation ${
        danger ? 'text-rose-700 dark:text-rose-300' : ''
      } ${pressed ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200' : ''}`}
    >
      <Icon size={18} aria-hidden="true" />
    </button>
  );
}
