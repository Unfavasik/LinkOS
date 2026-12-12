export interface SignupPersonaMeta {
  id: string;
  title: string;
  sub: string;
}

export interface SignupInterestMeta {
  id: string;
  label: string;
}

export const SIGNUP_PERSONA_META: readonly SignupPersonaMeta[] = [
  { id: 'individual', title: 'Individual', sub: 'Student, creator, or hobbyist' },
  { id: 'business', title: 'Business Owner', sub: 'Running a local or online shop' },
  { id: 'developer', title: 'Developer', sub: 'Building for clients or myself' },
  { id: 'agency', title: 'Agency', sub: 'Managing multiple client sites' },
] as const;

export const SIGNUP_INTEREST_META: readonly SignupInterestMeta[] = [
  { id: 'templates', label: 'Website Templates' },
  { id: 'ecommerce', label: 'Ecommerce' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'blog', label: 'Blog / Content' },
  { id: 'landing', label: 'Landing Pages' },
  { id: 'tools', label: 'Business Tools' },
  { id: 'domain', label: 'Custom Domain' },
  { id: 'other', label: 'Other' },
] as const;

export const SIGNUP_REFERRAL_OPTIONS: readonly string[] = [
  'Google Search',
  'Social Media',
  'Friend or Colleague',
  'YouTube',
  'Other',
] as const;

const PERSONA_BY_ID = new Map(SIGNUP_PERSONA_META.map((item) => [item.id, item]));
const INTEREST_BY_ID = new Map(SIGNUP_INTEREST_META.map((item) => [item.id, item]));

export const MAX_PERSONA_LENGTH = 64;
export const MAX_INTEREST_LENGTH = 64;
export const MAX_INTERESTS_COUNT = 16;
export const MAX_REFERRAL_LENGTH = 120;

export interface SignupOnboardingInput {
  persona?: string | null;
  interests?: string[] | null;
  heardFrom?: string | null;
  completedAt?: string | null;
}

export interface NormalizedSignupOnboarding {
  signup_persona: string | null;
  signup_interests: string[];
  referral_source: string | null;
  onboarding_completed_at: string | null;
}

export interface ResolvedSignupOnboarding {
  personaId: string | null;
  personaTitle: string | null;
  personaSubtitle: string | null;
  interests: Array<{ id: string; label: string }>;
  referralSource: string | null;
  completedAt: string | null;
  hasAnyData: boolean;
}

function cleanBoundedText(value: unknown, maxLen: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.replace(/\s+/g, ' ').trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}

export function normalizeSignupInterests(values: unknown): string[] {
  let rawItems: unknown[] = [];

  if (Array.isArray(values)) {
    rawItems = values;
  } else if (typeof values === 'string' && values.trim()) {
    const trimmed = values.trim();
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) rawItems = parsed;
      } catch {
        rawItems = trimmed.split(',');
      }
    } else {
      rawItems = trimmed.split(',');
    }
  }

  const seen = new Set<string>();
  const cleaned: string[] = [];

  for (const item of rawItems) {
    const normalized = cleanBoundedText(item, MAX_INTEREST_LENGTH);
    if (!normalized) continue;
    const key = normalized.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    cleaned.push(normalized);
    if (cleaned.length >= MAX_INTERESTS_COUNT) break;
  }

  return cleaned;
}

export function normalizeSignupOnboarding(
  input: SignupOnboardingInput,
  nowIso?: string,
): NormalizedSignupOnboarding {
  const persona = cleanBoundedText(input.persona, MAX_PERSONA_LENGTH);
  const interests = normalizeSignupInterests(input.interests);
  const referralSource = cleanBoundedText(input.heardFrom, MAX_REFERRAL_LENGTH);
  const hasAny = Boolean(persona || interests.length > 0 || referralSource);

  let completedAt: string | null = null;
  if (typeof input.completedAt === 'string' && !Number.isNaN(Date.parse(input.completedAt))) {
    completedAt = input.completedAt;
  } else if (hasAny && nowIso && !Number.isNaN(Date.parse(nowIso))) {
    completedAt = nowIso;
  }

  return {
    signup_persona: persona,
    signup_interests: interests,
    referral_source: referralSource,
    onboarding_completed_at: completedAt,
  };
}

export function getPersonaDisplay(personaId: string | null | undefined): {
  title: string | null;
  subtitle: string | null;
} {
  const clean = cleanBoundedText(personaId, MAX_PERSONA_LENGTH);
  if (!clean) return { title: null, subtitle: null };
  const exact = PERSONA_BY_ID.get(clean.toLowerCase());
  if (exact) return { title: exact.title, subtitle: exact.sub };
  return {
    title: clean.charAt(0).toUpperCase() + clean.slice(1),
    subtitle: null,
  };
}

export function getInterestLabel(interestId: string): string {
  const clean = cleanBoundedText(interestId, MAX_INTEREST_LENGTH);
  if (!clean) return '';
  const exact = INTEREST_BY_ID.get(clean.toLowerCase());
  if (exact) return exact.label;
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

/**
 * Resolves signup onboarding details from a `public.user_profiles` row.
 * Reads dedicated columns first and falls back to `_signup_*` keys inside
 * `social_links` so data displays even before the SQL migration is applied.
 */
export function extractSignupOnboardingFromRow(row: {
  signup_persona?: string | null;
  signup_interests?: string[] | null;
  referral_source?: string | null;
  onboarding_completed_at?: string | null;
  social_links?: Record<string, unknown> | null;
} | null | undefined): ResolvedSignupOnboarding {
  if (!row) {
    return {
      personaId: null,
      personaTitle: null,
      personaSubtitle: null,
      interests: [],
      referralSource: null,
      completedAt: null,
      hasAnyData: false,
    };
  }

  const social = row.social_links && typeof row.social_links === 'object' ? row.social_links : null;
  const rawPersona = row.signup_persona ?? (typeof social?._signup_persona === 'string' ? social._signup_persona : null);
  const rawInterests =
    Array.isArray(row.signup_interests) && row.signup_interests.length > 0
      ? row.signup_interests
      : social?._signup_interests;
  const rawReferral =
    row.referral_source ?? (typeof social?._signup_referral === 'string' ? social._signup_referral : null);
  const rawCompletedAt =
    row.onboarding_completed_at ??
    (typeof social?._signup_completed_at === 'string' ? social._signup_completed_at : null);

  const normalized = normalizeSignupOnboarding({
    persona: rawPersona,
    interests: normalizeSignupInterests(rawInterests),
    heardFrom: rawReferral,
    completedAt: rawCompletedAt,
  });

  const personaDisplay = getPersonaDisplay(normalized.signup_persona);
  const interests = normalized.signup_interests.map((id) => ({
    id,
    label: getInterestLabel(id),
  }));

  const hasAnyData = Boolean(
    normalized.signup_persona || interests.length > 0 || normalized.referral_source,
  );

  return {
    personaId: normalized.signup_persona,
    personaTitle: personaDisplay.title,
    personaSubtitle: personaDisplay.subtitle,
    interests,
    referralSource: normalized.referral_source,
    completedAt: normalized.onboarding_completed_at,
    hasAnyData,
  };
}

/**
 * Encodes normalized signup onboarding fields into `_signup_*` fallback keys
 * inside `social_links` for environments where the new columns are not yet deployed.
 */
export function buildSocialLinksOnboardingFallback(
  existingSocialLinks: Record<string, string | undefined> | null | undefined,
  normalized: NormalizedSignupOnboarding,
): Record<string, string | undefined> {
  const next: Record<string, string | undefined> = { ...(existingSocialLinks ?? {}) };
  if (normalized.signup_persona) next._signup_persona = normalized.signup_persona;
  if (normalized.signup_interests.length > 0) {
    next._signup_interests = JSON.stringify(normalized.signup_interests);
  }
  if (normalized.referral_source) next._signup_referral = normalized.referral_source;
  if (normalized.onboarding_completed_at) {
    next._signup_completed_at = normalized.onboarding_completed_at;
  }
  return next;
}
