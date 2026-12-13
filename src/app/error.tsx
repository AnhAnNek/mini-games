'use client';

import React from 'react';
import Link from 'next/link';
import { RotateCcw } from 'lucide-react';
import { useAppPreferences } from '@/components/providers/AppPreferencesProvider';

interface ErrorPageProps {
  reset: () => void;
}

export default function GlobalErrorPage({ reset }: ErrorPageProps) {
  const { dict } = useAppPreferences();

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
      <span className="rounded-full bg-red-500/15 px-3 py-1 text-xs font-bold text-red-600 dark:text-red-400">
        500
      </span>
      <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">
        {dict.errors.serverErrorTitle}
      </h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        {dict.errors.serverErrorDesc}
      </p>
      <div className="mt-6 flex items-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>{dict.errors.retry}</span>
        </button>
        <Link
          href="/"
          className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {dict.errors.backHome}
        </Link>
      </div>
    </div>
  );
}
