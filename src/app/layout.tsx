import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import React from 'react';
import { normalizeLocale } from '@/client/i18n/dictionaries';
import { parseMusicTrack } from '@/components/game/music-tracks';
import {
  AppPreferencesProvider,
  type ThemeMode,
} from '@/components/providers/AppPreferencesProvider';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import './globals.css';

export const metadata: Metadata = {
  title: 'Chess Arena — International Chess & Xiangqi',
  description:
    'Self-hosted online International Chess (Cờ vua) and Chinese Chess / Xiangqi (Cờ tướng) platform with Stockfish, Pikafish, real-time multiplayer, and Elo rankings.',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const initialLocale = normalizeLocale(cookieStore.get('chess_arena_lang')?.value);
  const rawTheme = cookieStore.get('chess_arena_theme')?.value;
  const initialTheme: ThemeMode = rawTheme === 'dark' ? 'dark' : 'light';
  const initialMusicEnabled = cookieStore.get('chess_arena_music')?.value !== 'off';
  const initialMusicTrack = parseMusicTrack(cookieStore.get('chess_arena_music_track')?.value);

  return (
    <html
      lang={initialLocale}
      className={initialTheme === 'dark' ? 'dark' : undefined}
      suppressHydrationWarning
    >
      <body className="flex min-h-screen flex-col antialiased" suppressHydrationWarning>
        <AppPreferencesProvider
          initialLocale={initialLocale}
          initialTheme={initialTheme}
          initialMusicEnabled={initialMusicEnabled}
          initialMusicTrack={initialMusicTrack}
        >
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </AppPreferencesProvider>
      </body>
    </html>
  );
}
