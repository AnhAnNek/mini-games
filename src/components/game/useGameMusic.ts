'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useAppPreferences } from '@/components/providers/AppPreferencesProvider';
import type { MusicTrackId } from './music-tracks';

export function useGameMusic(active: boolean) {
  const { locale, musicEnabled: enabled, musicTrack: trackId, setMusicEnabled, setMusicTrack } = useAppPreferences();
  const track = useRef<HTMLAudioElement | null>(null);
  const playbackRequested = useRef(false);

  const attachAudio = useCallback((audio: HTMLAudioElement | null) => {
    track.current?.pause();
    track.current = audio;
    playbackRequested.current = false;
  }, []);

  const play = useCallback(() => {
    const audio = track.current;
    if (!audio?.paused || document.hidden) return;

    void audio.play().catch(() => {
      // Retry on the next board gesture if playback was blocked or interrupted.
    });
  }, []);

  useEffect(() => {
    function syncPlayback() {
      if (!active || !enabled || document.hidden) track.current?.pause();
      else if (playbackRequested.current) play();
    }

    syncPlayback();
    document.addEventListener('visibilitychange', syncPlayback);
    return () => document.removeEventListener('visibilitychange', syncPlayback);
  }, [active, enabled, trackId, play]);

  function start() {
    if (!active || !enabled) return;
    playbackRequested.current = true;
    play();
  }

  function toggle() {
    setMusicEnabled(!enabled);
    if (enabled) track.current?.pause();
    else if (active) {
      playbackRequested.current = true;
      play();
    }
  }

  function selectTrack(next: MusicTrackId) {
    if (next === trackId) return;
    track.current?.pause();
    if (active && enabled) playbackRequested.current = true;
    setMusicTrack(next);
  }

  const label = locale === 'vi' ? 'Nhạc nền' : 'Background music';
  return { attachAudio, enabled, label, trackId, selectTrack, start, toggle };
}
