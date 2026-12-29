/**
 * Offline-safe, zero-network notification sound synthesizer built with the Web Audio API.
 * Works reliably offline and on ultra-slow connections because no audio files are fetched.
 */

export type NotificationSoundId = 'chime' | 'pulse' | 'ripple';

export interface NotificationSoundOption {
  id: NotificationSoundId;
  name: string;
  tagline: string;
  notesLabel: string;
}

export const NOTIFICATION_SOUNDS: readonly NotificationSoundOption[] = [
  {
    id: 'chime',
    name: 'Crystal Chime',
    tagline: 'Bright glass two-note chime for instant alerts',
    notesLabel: 'Crisp Bell',
  },
  {
    id: 'pulse',
    name: 'Soft Pulse',
    tagline: 'Warm rounded marimba tap that stays calm',
    notesLabel: 'Warm Tap',
  },
  {
    id: 'ripple',
    name: 'Aurora Ripple',
    tagline: 'Gentle three-tone ascending triad shimmer',
    notesLabel: 'Soft Chord',
  },
] as const;

const VALID_SOUND_IDS: ReadonlySet<NotificationSoundId> = new Set(['chime', 'pulse', 'ripple']);

export function isValidNotificationSoundId(val: unknown): val is NotificationSoundId {
  return typeof val === 'string' && VALID_SOUND_IDS.has(val as NotificationSoundId);
}

export function getNotificationSoundMeta(id: NotificationSoundId): NotificationSoundOption {
  return NOTIFICATION_SOUNDS.find((s) => s.id === id) ?? NOTIFICATION_SOUNDS[0];
}

let sharedAudioCtx: AudioContext | null = null;

function getNotificationAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new Ctor();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume().catch(() => {
        // Ignore browser autoplay restrictions silently.
      });
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

interface SynthNote {
  freq: number;
  delay: number;
  duration: number;
  gain: number;
  type: OscillatorType;
  harmonicRatio?: number;
  harmonicGain?: number;
}

export const SOUND_PRESETS: Record<NotificationSoundId, readonly SynthNote[]> = {
  // Type 1: Crystal Chime — bright E5 -> B5 bell chime with subtle octave sparkle
  chime: [
    { freq: 659.25, delay: 0.0, duration: 0.34, gain: 0.5, type: 'sine', harmonicRatio: 2, harmonicGain: 0.14 },
    { freq: 987.77, delay: 0.095, duration: 0.58, gain: 0.62, type: 'sine', harmonicRatio: 2, harmonicGain: 0.16 },
  ],
  // Type 2: Soft Pulse — warm muted wood/marimba droplet G4 -> D5 -> G5
  pulse: [
    { freq: 392.0, delay: 0.0, duration: 0.18, gain: 0.45, type: 'triangle', harmonicRatio: 1.5, harmonicGain: 0.08 },
    { freq: 587.33, delay: 0.075, duration: 0.24, gain: 0.5, type: 'triangle', harmonicRatio: 1.5, harmonicGain: 0.08 },
    { freq: 783.99, delay: 0.16, duration: 0.32, gain: 0.4, type: 'sine' },
  ],
  // Type 3: Aurora Ripple — calm ascending triad C5 -> E5 -> G5 -> C6
  ripple: [
    { freq: 523.25, delay: 0.0, duration: 0.32, gain: 0.42, type: 'sine', harmonicRatio: 2, harmonicGain: 0.1 },
    { freq: 659.25, delay: 0.065, duration: 0.36, gain: 0.45, type: 'sine', harmonicRatio: 2, harmonicGain: 0.1 },
    { freq: 783.99, delay: 0.13, duration: 0.44, gain: 0.5, type: 'sine', harmonicRatio: 2, harmonicGain: 0.12 },
    { freq: 1046.5, delay: 0.2, duration: 0.56, gain: 0.38, type: 'sine' },
  ],
};

function schedulePreset(ctx: AudioContext, soundId: NotificationSoundId): boolean {
  const preset = SOUND_PRESETS[soundId] ?? SOUND_PRESETS.chime;

  try {
    const now = ctx.currentTime + 0.015;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(0.22, now + 0.018);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
    master.connect(ctx.destination);

    for (const note of preset) {
      const start = now + note.delay;
      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();

      osc.type = note.type;
      osc.frequency.setValueAtTime(note.freq, start);

      noteGain.gain.setValueAtTime(0.0001, start);
      noteGain.gain.linearRampToValueAtTime(note.gain, start + 0.012);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, start + note.duration);

      osc.connect(noteGain);
      noteGain.connect(master);

      osc.start(start);
      osc.stop(start + note.duration + 0.04);

      if (note.harmonicRatio && note.harmonicGain) {
        const overtone = ctx.createOscillator();
        const overtoneGain = ctx.createGain();
        overtone.type = 'triangle';
        overtone.frequency.setValueAtTime(note.freq * note.harmonicRatio, start);
        overtoneGain.gain.setValueAtTime(0.0001, start);
        overtoneGain.gain.linearRampToValueAtTime(note.harmonicGain, start + 0.01);
        overtoneGain.gain.exponentialRampToValueAtTime(0.0001, start + note.duration * 0.55);
        overtone.connect(overtoneGain);
        overtoneGain.connect(master);
        overtone.start(start);
        overtone.stop(start + note.duration * 0.6 + 0.04);
      }
    }

    return true;
  } catch {
    return false;
  }
}

export function playNotificationSound(
  soundId: NotificationSoundId = 'chime',
): boolean {
  const ctx = getNotificationAudioContext();
  if (!ctx) return false;

  if (ctx.state === 'suspended') {
    void ctx.resume()
      .then(() => {
        schedulePreset(ctx, soundId);
      })
      .catch(() => {
        // Ignore browser autoplay restrictions silently.
      });
    return true;
  }

  return schedulePreset(ctx, soundId);
}
