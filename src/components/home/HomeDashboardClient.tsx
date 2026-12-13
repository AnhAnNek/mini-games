'use client';

import React from 'react';
import Link from 'next/link';
import {
  Activity,
  Bot,
  ChevronRight,
  Clock,
  Database,
  ShieldCheck,
  Swords,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAppPreferences } from '@/components/providers/AppPreferencesProvider';
import {
  ChessBoardPreviewSvg,
  XiangqiBoardPreviewSvg,
} from '@/components/ui/VariantPreviewSvg';
import type { HomeDashboardData } from '@/modules/home/home.service';

interface Props {
  initialData: HomeDashboardData;
}

export function HomeDashboardClient({ initialData }: Props) {
  const { dict, locale, selectedVariant, setSelectedVariant } = useAppPreferences();
  const variantQuery = `?variant=${selectedVariant.toLowerCase()}`;

  const modeCards = [
    {
      key: 'online',
      href: `/play/online${variantQuery}`,
      icon: Swords,
      accent: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 ring-emerald-500/20',
      ...dict.home.modes.online,
    },
    {
      key: 'ai',
      href: `/play/ai${variantQuery}`,
      icon: Bot,
      accent: 'text-sky-600 dark:text-sky-400 bg-sky-500/10 ring-sky-500/20',
      ...dict.home.modes.ai,
    },
    {
      key: 'friends',
      href: `/play/online${variantQuery}&mode=private`,
      icon: UserPlus,
      accent: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 ring-amber-500/20',
      ...dict.home.modes.friends,
    },
    {
      key: 'local',
      href: `/play/local${variantQuery}`,
      icon: Users,
      accent: 'text-violet-600 dark:text-violet-400 bg-violet-500/10 ring-violet-500/20',
      ...dict.home.modes.local,
    },
  ];

  const statItems = [
    { label: dict.home.statsActiveGames, value: initialData.stats.activeOnlineGames },
    { label: dict.home.statsOpenRooms, value: initialData.stats.openPublicRooms },
    { label: dict.home.statsPlayers, value: initialData.stats.registeredPlayers },
    { label: dict.home.statsCompleted, value: initialData.stats.completedGames },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* Hero & Variant Picker */}
      <section className="arena-card rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {dict.home.heroBadge}
          </span>
          <span className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300">
            {dict.home.phaseBadge}
          </span>
        </div>

        <div className="mt-5 max-w-3xl">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            {dict.home.heroTitle}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
            {dict.home.heroSubtitle}
          </p>
        </div>

        {/* Variant Selection Cards */}
        <div className="mt-7">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {dict.home.selectVariant}
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            <button
              type="button"
              onClick={() => setSelectedVariant('CHESS')}
              aria-pressed={selectedVariant === 'CHESS'}
              className={`flex items-center gap-4 rounded-xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                selectedVariant === 'CHESS'
                  ? 'border-emerald-500 bg-emerald-500/5 ring-1 ring-emerald-500/40'
                  : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
              }`}
            >
              <ChessBoardPreviewSvg />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                    {dict.home.chessTitle}
                  </h2>
                  {selectedVariant === 'CHESS' && (
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500" />
                  )}
                </div>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  {dict.home.chessSubtitle}
                </p>
                <span className="mt-2.5 inline-block rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {dict.home.chessMeta}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSelectedVariant('XIANGQI')}
              aria-pressed={selectedVariant === 'XIANGQI'}
              className={`flex items-center gap-4 rounded-xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 ${
                selectedVariant === 'XIANGQI'
                  ? 'border-red-500 bg-red-500/5 ring-1 ring-red-500/40'
                  : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
              }`}
            >
              <XiangqiBoardPreviewSvg locale={locale} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                    {dict.home.xiangqiTitle}
                  </h2>
                  {selectedVariant === 'XIANGQI' && (
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-red-500" />
                  )}
                </div>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  {dict.home.xiangqiSubtitle}
                </p>
                <span className="mt-2.5 inline-block rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {dict.home.xiangqiMeta}
                </span>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* Four Game Modes */}
      <section aria-labelledby="modes-heading">
        <h2
          id="modes-heading"
          className="mb-4 text-lg font-semibold tracking-tight text-slate-900 dark:text-white"
        >
          {dict.home.modesHeading}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {modeCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.key}
                href={card.href}
                className="arena-card group flex flex-col justify-between rounded-xl p-5 transition-colors hover:border-emerald-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                <div>
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ring-1 ${card.accent}`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {card.desc}
                  </p>
                </div>
                <div className="mt-5 flex items-center gap-1 text-sm font-semibold text-emerald-600 transition-transform group-hover:translate-x-0.5 dark:text-emerald-400">
                  <span>{card.cta}</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Honest Live Platform Metrics (never fabricated) */}
      <section aria-labelledby="stats-heading" className="arena-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-emerald-500" aria-hidden="true" />
            <h2 id="stats-heading" className="text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              {dict.home.statsHeading}
            </h2>
          </div>
          {!initialData.databaseAvailable && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-700 dark:text-amber-300">
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              {dict.home.statsDbOffline}
            </span>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {statItems.map((item) => (
            <div
              key={item.label}
              className="arena-surface rounded-xl px-4 py-3.5"
            >
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {item.label}
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {item.value === null ? '—' : item.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Leaderboard & Recent Games */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="arena-card rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-500" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {dict.home.leaderboardHeading}
              </h2>
            </div>
            <Link
              href="/leaderboard"
              className="text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
            >
              {dict.home.viewAll}
            </Link>
          </div>

          {initialData.leaderboard.length === 0 ? (
            <p className="mt-6 rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
              {dict.home.leaderboardEmpty}
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
              {initialData.leaderboard.map((entry, idx) => (
                <div
                  key={`${entry.username}-${entry.variant}-${entry.timeControlCategory}`}
                  className="flex items-center justify-between py-2.5 text-sm"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-5 text-xs font-semibold text-slate-400">
                      #{idx + 1}
                    </span>
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {entry.displayName}
                    </span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {entry.variant} • {entry.timeControlCategory}
                    </span>
                  </div>
                  <span className="font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {entry.rating}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="arena-card rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-sky-500" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {dict.home.recentGamesHeading}
              </h2>
            </div>
          </div>

          {initialData.recentGames.length === 0 ? (
            <p className="mt-6 rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
              {dict.home.recentGamesEmpty}
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
              {initialData.recentGames.map((game) => (
                <div key={game.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                      {game.firstPlayerName} vs {game.secondPlayerName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {game.variant} • {game.mode}
                    </p>
                  </div>
                  <span className="ml-3 shrink-0 rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    {game.result ?? '—'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
