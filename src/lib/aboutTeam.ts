export interface AboutTeamMember {
  id: string;
  name: string;
  role: string;
  focus: string;
  bio: string;
  image_url: string | null;
  is_public: boolean;
  is_founder: boolean;
  founder_quote: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface AboutTeamDraft {
  name: string;
  role: string;
  focus?: string;
  bio?: string;
  image_url?: string | null;
  is_public?: boolean;
  is_founder?: boolean;
  founder_quote?: string | null;
  sort_order?: number;
}

export interface SanitizedAboutTeamPayload {
  name: string;
  role: string;
  focus: string;
  bio: string;
  image_url: string | null;
  is_public: boolean;
  is_founder: boolean;
  founder_quote: string | null;
  sort_order: number;
}

export const DEFAULT_FOUNDER_QUOTE =
  'Local businesses are the heartbeat of every neighborhood. When we remove the technical barrier between a great shop and its customers, everyone in that community wins.';

export const DEFAULT_SIGNUPS_CLOSED_MESSAGE =
  'New account registrations are temporarily paused. Existing users can still sign in.';

/**
 * Accepts only null/empty or safe HTTPS image URLs (such as Supabase Storage public URLs).
 * Rejects javascript:, data:, blob:, http:, and local hardcoded asset paths.
 */
export function sanitizeTeamImageUrl(url: string | null | undefined): string | null {
  const trimmed = (url ?? '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (!parsed.hostname) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function sanitizeAboutTeamInput(
  input: AboutTeamDraft,
): { ok: true; value: SanitizedAboutTeamPayload } | { ok: false; error: string } {
  const name = (input.name ?? '').trim().slice(0, 80);
  if (!name) {
    return { ok: false, error: 'Member name is required.' };
  }

  const role = (input.role ?? '').trim().slice(0, 80);
  if (!role) {
    return { ok: false, error: 'Role or title is required.' };
  }

  const rawImage = (input.image_url ?? '').trim();
  const safeImage = sanitizeTeamImageUrl(rawImage);
  if (rawImage && !safeImage) {
    return { ok: false, error: 'Photo URL must be a valid HTTPS image link.' };
  }

  const focus = (input.focus ?? '').trim().slice(0, 120);
  const bio = (input.bio ?? '').trim().slice(0, 400);
  const is_public = input.is_public !== false;
  const is_founder = Boolean(input.is_founder);
  const rawQuote = (input.founder_quote ?? '').trim().slice(0, 420);
  const founder_quote = rawQuote ? rawQuote : null;

  const parsedOrder = Number.isFinite(input.sort_order) ? Math.round(Number(input.sort_order)) : 0;
  const sort_order = Math.max(0, Math.min(9999, parsedOrder));

  return {
    ok: true,
    value: {
      name,
      role,
      focus,
      bio,
      image_url: safeImage,
      is_public,
      is_founder,
      founder_quote,
      sort_order,
    },
  };
}

/**
 * Strictly returns only public team members in display order.
 * Hidden members (is_public === false) are completely excluded.
 */
export function getPublicVisibleTeamMembers(members: readonly AboutTeamMember[]): AboutTeamMember[] {
  return members
    .filter((m) => m.is_public === true)
    .slice()
    .sort((a, b) => {
      if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
      const timeA = Date.parse(a.created_at || '') || 0;
      const timeB = Date.parse(b.created_at || '') || 0;
      if (timeA !== timeB) return timeA - timeB;
      return a.name.localeCompare(b.name);
    });
}

/**
 * Returns the featured founder ONLY if they are currently public.
 * If the founder is hidden by an admin, the Founder Note is also hidden.
 */
export function getPublicFounderMember(members: readonly AboutTeamMember[]): AboutTeamMember | null {
  const visible = getPublicVisibleTeamMembers(members);
  return visible.find((m) => m.is_founder === true) ?? null;
}

export function getTeamMemberInitials(name: string | null | undefined): string {
  const parts = (name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'TM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

/**
 * Extracts a safe `team/<file>.webp` object path from a Supabase Storage public URL
 * belonging to the `site-assets` bucket so old photos can be cleaned up safely.
 */
export function extractTeamStoragePath(publicUrl: string | null | undefined): string | null {
  const safe = sanitizeTeamImageUrl(publicUrl);
  if (!safe) return null;
  try {
    const parsed = new URL(safe);
    const marker = '/storage/v1/object/public/site-assets/';
    const idx = parsed.pathname.indexOf(marker);
    if (idx === -1) return null;
    const rel = decodeURIComponent(parsed.pathname.slice(idx + marker.length));
    if (!rel.startsWith('team/') || rel.includes('..') || rel.length <= 'team/'.length) {
      return null;
    }
    return rel;
  } catch {
    return null;
  }
}

export function isNewSignupAllowed(
  settings: { allow_new_signups?: boolean | null } | null | undefined,
): boolean {
  if (!settings) return true;
  return settings.allow_new_signups !== false;
}

export function getSignupsClosedMessage(
  settings: { signups_closed_message?: string | null } | null | undefined,
): string {
  const msg = (settings?.signups_closed_message ?? '').trim();
  return msg || DEFAULT_SIGNUPS_CLOSED_MESSAGE;
}
