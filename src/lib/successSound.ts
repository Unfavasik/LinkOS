/**
 * Synthesizes a warm, pleasant rising chime using the Web Audio API
 * when a user's website is published live. Requires no external audio files
 * and degrades silently when audio is unavailable or autoplay-blocked.
 */

import { getAppPreferences } from './appPreferences';

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    if (!sharedCtx || sharedCtx.state === 'closed') {
      sharedCtx = new Ctor();
    }
    if (sharedCtx.state === 'suspended') {
      void sharedCtx.resume().catch(() => {
        // Ignore autoplay restrictions gracefully.
      });
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

export function playPublishSuccessSound(options?: { force?: boolean }): boolean {
  if (!options?.force && !getAppPreferences().soundEffects) {
    return false;
  }
  const ctx = getAudioContext();
  if (!ctx) return false;

  try {
    const now = ctx.currentTime + 0.02;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(0.18, now + 0.025);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
    master.connect(ctx.destination);

    // Warm ascending major-9th bell arpeggio: C5, E5, G5, B5, C6
    const notes: Array<{ freq: number; delay: number; duration: number; gain: number }> = [
      { freq: 523.25, delay: 0.0, duration: 0.52, gain: 0.55 },
      { freq: 659.25, delay: 0.08, duration: 0.56, gain: 0.52 },
      { freq: 783.99, delay: 0.16, duration: 0.65, gain: 0.58 },
      { freq: 1046.5, delay: 0.25, duration: 0.85, gain: 0.7 },
    ];

    for (const note of notes) {
      const start = now + note.delay;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const noteGain = ctx.createGain();
      const overtoneGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, start);

      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(note.freq * 2, start);

      noteGain.gain.setValueAtTime(0.0001, start);
      noteGain.gain.linearRampToValueAtTime(note.gain, start + 0.018);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, start + note.duration);

      overtoneGain.gain.setValueAtTime(0.0001, start);
      overtoneGain.gain.linearRampToValueAtTime(note.gain * 0.12, start + 0.015);
      overtoneGain.gain.exponentialRampToValueAtTime(0.0001, start + note.duration * 0.45);

      osc.connect(noteGain);
      overtone.connect(overtoneGain);
      noteGain.connect(master);
      overtoneGain.connect(master);

      osc.start(start);
      overtone.start(start);
      osc.stop(start + note.duration + 0.05);
      overtone.stop(start + note.duration * 0.5 + 0.05);
    }

    return true;
  } catch {
    return false;
  }
}
