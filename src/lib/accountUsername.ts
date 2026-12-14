export const RESERVED_ACCOUNT_USERNAMES = new Set<string>([
  'dashboard',
  'login',
  'signup',
  'onboarding',
  'api',
  'admin',
  'auth',
  'settings',
  'templates',
  'pricing',
  'site',
  'features',
  'about',
  'contact',
  'support',
  'help',
  'legal',
  'privacy',
  'terms',
  'feedback',
  'announcements',
  'resources',
  'studio',
  'delete-account',
  'linkos',
  'root',
  'www',
]);

export const ACCOUNT_USERNAME_MIN_LENGTH = 4;
export const ACCOUNT_USERNAME_MAX_LENGTH = 30;
export const ACCOUNT_USERNAME_REGEX = /^[a-z0-9](?:[a-z0-9-]{2,28}[a-z0-9])$/;

/**
 * Live input sanitizer while the user is typing in the username field.
 * Lowercases, converts spaces/underscores to hyphens, strips invalid characters,
 * collapses consecutive hyphens, removes leading hyphens, and caps at 30 chars.
 * Intentionally allows a single trailing hyphen mid-typing so typing "my-name" feels natural.
 */
export function sanitizeAccountUsernameInput(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-{2,}/g, '-')
    .replace(/^-+/, '')
    .slice(0, ACCOUNT_USERNAME_MAX_LENGTH);
}

/**
 * Final canonical account username (strips leading and trailing hyphens).
 */
export function normalizeAccountUsername(raw: string): string {
  return sanitizeAccountUsernameInput(raw).replace(/-+$/g, '');
}

export type AccountUsernameValidationResult =
  | { ok: true; clean: string }
  | { ok: false; clean: string; error: string };

export function validateAccountUsername(raw: string): AccountUsernameValidationResult {
  const clean = normalizeAccountUsername(raw);

  if (!clean) {
    return { ok: false, clean, error: 'Username is required.' };
  }
  if (clean.length < ACCOUNT_USERNAME_MIN_LENGTH) {
    return {
      ok: false,
      clean,
      error: `Username must be at least ${ACCOUNT_USERNAME_MIN_LENGTH} characters.`,
    };
  }
  if (clean.length > ACCOUNT_USERNAME_MAX_LENGTH) {
    return {
      ok: false,
      clean,
      error: `Username must be ${ACCOUNT_USERNAME_MAX_LENGTH} characters or fewer.`,
    };
  }
  if (!ACCOUNT_USERNAME_REGEX.test(clean)) {
    return {
      ok: false,
      clean,
      error: 'Use lowercase letters, numbers, and hyphens only (cannot start or end with a hyphen).',
    };
  }
  if (RESERVED_ACCOUNT_USERNAMES.has(clean)) {
    return {
      ok: false,
      clean,
      error: 'This username is reserved. Please choose another one.',
    };
  }

  return { ok: true, clean };
}

function isEmailLike(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

/**
 * Resolves a clean user-facing handle for signed-in banners and headers.
 * Always prefers @username (account username first, then page username),
 * falls back to non-email display name, and never exposes a raw email/Gmail address.
 */
export function formatAccountHandle(options: {
  accountUsername?: string | null;
  pageUsername?: string | null;
  displayName?: string | null;
  fallback?: string;
}): string {
  const rawAccount = (options.accountUsername || '').trim().replace(/^@+/, '');
  if (rawAccount && !isEmailLike(rawAccount)) {
    return `@${rawAccount.toLowerCase()}`;
  }

  const rawPage = (options.pageUsername || '').trim().replace(/^@+/, '');
  if (rawPage && !isEmailLike(rawPage)) {
    return `@${rawPage.toLowerCase()}`;
  }

  const rawName = (options.displayName || '').trim();
  if (rawName && !isEmailLike(rawName)) {
    return rawName;
  }

  return options.fallback ?? 'Linkos Member';
}

/**
 * Extracts a normalized username from Supabase auth user metadata if present.
 */
export function extractMetadataUsername(
  metadata: Record<string, unknown> | null | undefined,
): string {
  if (!metadata || typeof metadata !== 'object') return '';
  const candidate = metadata.username ?? metadata.account_username ?? metadata.preferred_username;
  if (typeof candidate !== 'string') return '';
  const clean = normalizeAccountUsername(candidate);
  return clean.length >= ACCOUNT_USERNAME_MIN_LENGTH ? clean : '';
}

/**
 * Extracts a safe, non-email display name from Supabase auth user metadata.
 */
export function extractMetadataDisplayName(
  metadata: Record<string, unknown> | null | undefined,
): string {
  if (!metadata || typeof metadata !== 'object') return '';
  for (const key of ['display_name', 'full_name', 'business_name', 'name']) {
    const val = metadata[key];
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (trimmed && !isEmailLike(trimmed)) return trimmed;
    }
  }
  return '';
}
