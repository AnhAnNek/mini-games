import { Clock3 } from 'lucide-react';

export function GameClock({ ms, active, label }: { ms: number | null; active: boolean; label: string }) {
  const total = ms === null ? 0 : Math.max(0, Math.ceil(ms / 1000));
  const time = ms === null ? '∞' : `${Math.floor(total / 60).toString().padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  const low = ms !== null && ms <= 30_000;
  const tone = low
    ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200'
    : active
      ? 'bg-emerald-700 text-white dark:bg-emerald-500 dark:text-slate-950'
      : 'bg-[var(--surface-elevated)] text-[var(--text-primary)]';
  return (
    <span role="timer" aria-label={`${label} ${time}`} className={`inline-flex min-w-20 shrink-0 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 font-mono text-lg font-semibold leading-none tabular-nums sm:min-w-24 sm:text-xl ${tone}`}>
      <Clock3 size={13} aria-hidden="true" className="hidden sm:block" />{time}
    </span>
  );
}
