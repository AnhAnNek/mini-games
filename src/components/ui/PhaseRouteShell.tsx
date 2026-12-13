'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Layers } from 'lucide-react';
import { useAppPreferences } from '@/components/providers/AppPreferencesProvider';

interface PhaseRouteShellProps {
  titleKey: 'localTitle' | 'aiTitle' | 'onlineTitle' | 'leaderboardTitle' | 'login' | 'register';
  targetPhase: string;
}

export function PhaseRouteShell({ titleKey, targetPhase }: PhaseRouteShellProps) {
  const { dict } = useAppPreferences();

  const title =
    titleKey === 'login'
      ? dict.nav.login
      : titleKey === 'register'
        ? dict.nav.register
        : dict.placeholder[titleKey];

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="arena-card rounded-2xl p-6 sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          {targetPhase}
        </span>
        <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">{title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {dict.placeholder.inRoadmap}
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{dict.placeholder.backHome}</span>
        </Link>
      </div>
    </div>
  );
}
