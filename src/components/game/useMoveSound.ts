'use client';

import { useEffect, useRef, useState } from 'react';

export function useMoveSound(ply: number) {
  const [enabled, setEnabled] = useState(false);
  const context = useRef<AudioContext | null>(null);
  const lastPly = useRef(ply);

  useEffect(() => {
    const moved = ply === lastPly.current + 1;
    lastPly.current = ply;
    const audio = context.current;
    if (!enabled || !moved || audio?.state !== 'running') return;

    const tone = audio.createOscillator();
    const volume = audio.createGain();
    const start = audio.currentTime;
    tone.type = 'sine';
    tone.frequency.setValueAtTime(370, start);
    tone.frequency.exponentialRampToValueAtTime(150, start + 0.055);
    volume.gain.setValueAtTime(0.12, start);
    volume.gain.exponentialRampToValueAtTime(0.001, start + 0.065);
    tone.connect(volume);
    volume.connect(audio.destination);
    tone.start(start);
    tone.stop(start + 0.07);
  }, [enabled, ply]);

  useEffect(() => () => { void context.current?.close(); context.current = null; }, []);

  async function toggle() {
    if (enabled) {
      setEnabled(false);
      return;
    }
    if (typeof AudioContext === 'undefined') return;
    try {
      context.current ??= new AudioContext();
      await context.current.resume();
      setEnabled(true);
    } catch {
      setEnabled(false);
    }
  }

  return { enabled, toggle };
}
