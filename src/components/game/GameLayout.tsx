import type { ReactNode } from 'react';

export function GameLayout({ board, sidebar }: { board: ReactNode; sidebar: ReactNode }) {
  return (
    <div className="game-layout">
      <section className="game-stage min-w-0 space-y-2">{board}</section>
      {sidebar}
    </div>
  );
}

export function GameSetup({
  title, children, visual, status,
}: { title: string; children: ReactNode; visual: ReactNode; status?: ReactNode }) {
  return (
    <div className="mx-auto grid w-full max-w-5xl gap-4 px-4 py-6 md:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] md:gap-6 md:px-6 md:py-8">
      <section className="game-surface flex min-w-0 flex-col justify-center gap-6 p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
          {status}
        </div>
        {children}
      </section>
      <div className="game-surface grid min-w-0 place-items-center bg-[var(--surface-elevated)] p-4 sm:p-6">
        {visual}
      </div>
    </div>
  );
}
