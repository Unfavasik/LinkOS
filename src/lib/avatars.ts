export interface JonnaAvatarPreset {
  id: string;
  label: string;
  url: string;
}

/**
 * Curated avatars generated directly from the bundled Jonna Kids style definition
 * (`/public/assets/aistudio/jonna-kids_e4a8ffdc.json`, CC0 1.0 by DiceBear).
 */
export const JONNA_AVATARS: ReadonlyArray<JonnaAvatarPreset> = [
  { id: 'jonna-01', label: 'Maya', url: '/images/avatars/jonna-01.svg' },
  { id: 'jonna-02', label: 'Aarav', url: '/images/avatars/jonna-02.svg' },
  { id: 'jonna-03', label: 'Zoya', url: '/images/avatars/jonna-03.svg' },
  { id: 'jonna-04', label: 'Leo', url: '/images/avatars/jonna-04.svg' },
  { id: 'jonna-05', label: 'Nina', url: '/images/avatars/jonna-05.svg' },
  { id: 'jonna-06', label: 'Dev', url: '/images/avatars/jonna-06.svg' },
  { id: 'jonna-07', label: 'Amara', url: '/images/avatars/jonna-07.svg' },
  { id: 'jonna-08', label: 'Kabir', url: '/images/avatars/jonna-08.svg' },
  { id: 'jonna-09', label: 'Mila', url: '/images/avatars/jonna-09.svg' },
  { id: 'jonna-10', label: 'Sami', url: '/images/avatars/jonna-10.svg' },
  { id: 'jonna-11', label: 'Tara', url: '/images/avatars/jonna-11.svg' },
  { id: 'jonna-12', label: 'Ryan', url: '/images/avatars/jonna-12.svg' },
  { id: 'jonna-13', label: 'Hana', url: '/images/avatars/jonna-13.svg' },
  { id: 'jonna-14', label: 'Omar', url: '/images/avatars/jonna-14.svg' },
  { id: 'jonna-15', label: 'Iris', url: '/images/avatars/jonna-15.svg' },
  { id: 'jonna-16', label: 'Vivaan', url: '/images/avatars/jonna-16.svg' },
  { id: 'jonna-17', label: 'Clara', url: '/images/avatars/jonna-17.svg' },
  { id: 'jonna-18', label: 'Kofi', url: '/images/avatars/jonna-18.svg' },
  { id: 'jonna-19', label: 'Riley', url: '/images/avatars/jonna-19.svg' },
  { id: 'jonna-20', label: 'Anika', url: '/images/avatars/jonna-20.svg' },
  { id: 'jonna-21', label: 'Yusuf', url: '/images/avatars/jonna-21.svg' },
  { id: 'jonna-22', label: 'Chloe', url: '/images/avatars/jonna-22.svg' },
  { id: 'jonna-23', label: 'Noah', url: '/images/avatars/jonna-23.svg' },
  { id: 'jonna-24', label: 'Sana', url: '/images/avatars/jonna-24.svg' },
];

export const DEFAULT_AVATAR_URL = JONNA_AVATARS[0].url;

const LEGACY_DEFAULT_AVATAR_PATHS = new Set([
  '/images/default-avatar.png',
  'images/default-avatar.png',
]);

const PRESET_URL_SET = new Set(JONNA_AVATARS.map((item) => item.url));

function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Returns true when an avatar URL is empty or still points at the removed legacy placeholder PNG.
 */
export function isLegacyDefaultAvatar(url?: string | null): boolean {
  const trimmed = url?.trim();
  if (!trimmed) return true;
  if (LEGACY_DEFAULT_AVATAR_PATHS.has(trimmed)) return true;
  return trimmed.endsWith('/images/default-avatar.png');
}

/**
 * Returns true when the given URL is one of the built-in Jonna Kids preset avatars.
 */
export function isPresetAvatarUrl(url?: string | null): boolean {
  const trimmed = url?.trim();
  if (!trimmed) return false;
  return PRESET_URL_SET.has(trimmed);
}

/**
 * Deterministically maps a user identity string (id, email, username, or name) to a Jonna Kids avatar.
 */
export function getDeterministicJonnaAvatar(seed?: string | null): string {
  const normalized = seed?.trim().toLowerCase();
  if (!normalized) return DEFAULT_AVATAR_URL;
  const idx = hashSeed(normalized) % JONNA_AVATARS.length;
  return JONNA_AVATARS[idx].url;
}

/**
 * Resolves the avatar URL to display: preserves custom uploaded photos and chosen Jonna Kids presets,
 * while seamlessly replacing empty values or the removed legacy default PNG with a deterministic Jonna Kids avatar.
 */
export function resolveAvatarUrl(
  avatarUrl?: string | null,
  seed?: string | null,
): string {
  const trimmed = avatarUrl?.trim();
  if (trimmed && !isLegacyDefaultAvatar(trimmed)) {
    return trimmed;
  }
  return getDeterministicJonnaAvatar(seed);
}
