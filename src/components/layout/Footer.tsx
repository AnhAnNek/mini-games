'use client';

import React from 'react';
import Link from 'next/link';
import { useAppPreferences } from '@/components/providers/AppPreferencesProvider';

export function Footer() {
  const { dict } = useAppPreferences();

  return (
    <footer className="mt-auto border-t border-slate-200/80 bg-white/60 py-6 dark:border-slate-800/80 dark:bg-[#0b0f17]">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8 dark:text-slate-400">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {dict.brand.name}
          </span>
          <span>•</span>
          <span>{dict.footer.variants}</span>
        </div>
        <div className="flex items-center gap-4">
          <span>{dict.footer.selfHosted}</span>
          <Link
            href="/api/health"
            className="font-medium text-emerald-600 underline-offset-4 hover:underline dark:text-emerald-400"
          >
            {dict.footer.health}
          </Link>
        </div>
      </div>
    </footer>
  );
}
