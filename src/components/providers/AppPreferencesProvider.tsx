'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DICTIONARIES, type Dictionary, type Locale } from '@/client/i18n/dictionaries';
import type { MusicTrackId } from '@/components/game/music-tracks';
import type { GameVariant } from '@/core/game/types';

export type ThemeMode = 'dark' | 'light';

interface AppPreferencesContextValue {
  locale: Locale;
  dict: Dictionary;
  theme: ThemeMode;
  selectedVariant: GameVariant;
  musicEnabled: boolean;
  musicTrack: MusicTrackId;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
  setMusicEnabled: (enabled: boolean) => void;
  setMusicTrack: (track: MusicTrackId) => void;
  setSelectedVariant: (variant: GameVariant) => void;
}

const AppPreferencesContext = createContext<AppPreferencesContextValue | null>(null);

interface Props {
  initialLocale: Locale;
  initialTheme: ThemeMode;
  initialMusicEnabled: boolean;
  initialMusicTrack: MusicTrackId;
  children: React.ReactNode;
}

export function AppPreferencesProvider({ initialLocale, initialTheme, initialMusicEnabled, initialMusicTrack, children }: Props) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  const [theme, setThemeState] = useState<ThemeMode>(initialTheme);
  const [selectedVariant, setSelectedVariant] = useState<GameVariant>('CHESS');
  const [musicEnabled, setMusicEnabledState] = useState(initialMusicEnabled);
  const [musicTrack, setMusicTrackState] = useState(initialMusicTrack);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    window.localStorage.setItem('chess_arena_lang', next);
    document.cookie = `chess_arena_lang=${next}; path=/; max-age=31536000; SameSite=Lax`;
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === 'vi' ? 'en' : 'vi');
  }, [locale, setLocale]);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
    window.localStorage.setItem('chess_arena_theme', next);
    document.cookie = `chess_arena_theme=${next}; path=/; max-age=31536000; SameSite=Lax`;
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  const setMusicEnabled = useCallback((enabled: boolean) => {
    setMusicEnabledState(enabled);
    document.cookie = `chess_arena_music=${enabled ? 'on' : 'off'}; path=/; max-age=31536000; SameSite=Lax`;
  }, []);

  const setMusicTrack = useCallback((track: MusicTrackId) => {
    setMusicTrackState(track);
    document.cookie = `chess_arena_music_track=${track}; path=/; max-age=31536000; SameSite=Lax`;
  }, []);

  const value = useMemo<AppPreferencesContextValue>(
    () => ({
      locale,
      dict: DICTIONARIES[locale],
      theme,
      selectedVariant,
      musicEnabled,
      musicTrack,
      setLocale,
      toggleLocale,
      setTheme,
      toggleTheme,
      setMusicEnabled,
      setMusicTrack,
      setSelectedVariant,
    }),
    [locale, theme, selectedVariant, musicEnabled, musicTrack, setLocale, toggleLocale, setTheme, toggleTheme, setMusicEnabled, setMusicTrack],
  );

  return (
    <AppPreferencesContext.Provider value={value}>
      {children}
    </AppPreferencesContext.Provider>
  );
}

export function useAppPreferences(): AppPreferencesContextValue {
  const ctx = useContext(AppPreferencesContext);
  if (!ctx) {
    throw new Error('useAppPreferences must be used within AppPreferencesProvider');
  }
  return ctx;
}
