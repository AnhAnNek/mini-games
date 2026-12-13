'use client';

import { Music2 } from 'lucide-react';
import { useAppPreferences } from '@/components/providers/AppPreferencesProvider';
import { GameAction } from './GameControls';
import { MUSIC_TRACKS, parseMusicTrack } from './music-tracks';
import type { useGameMusic } from './useGameMusic';

export function GameMusicControls({ music }: { music: ReturnType<typeof useGameMusic> }) {
  const { locale } = useAppPreferences();
  const trackLabel = locale === 'vi' ? 'Bản nhạc nền' : 'Background music track';

  return (
    <div className="inline-flex max-w-full items-center gap-1">
      <GameAction icon={Music2} label={music.label} pressed={music.enabled} onClick={music.toggle} />
      <select
        aria-label={trackLabel}
        title={trackLabel}
        className="min-h-10 w-44 max-w-full min-w-0 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] px-2 text-sm text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-emerald-600"
        value={music.trackId}
        onChange={(event) => music.selectTrack(parseMusicTrack(event.currentTarget.value))}
      >
        {MUSIC_TRACKS.map((track) => <option key={track.id} value={track.id}>{track[locale]}</option>)}
      </select>
    </div>
  );
}
