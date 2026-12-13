'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useAppPreferences } from '@/components/providers/AppPreferencesProvider';

export default function NotFoundPage() {
  const { dict } = useAppPreferences();

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
      <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
        404
      </span>
      <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">
        {dict.errors.notFoundTitle}
      </h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        {dict.errors.notFoundDesc}
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-500"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>{dict.errors.backHome}</span>
      </Link>
    </div>
  );
}
