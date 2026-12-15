import { normalizeAccountUsername } from './accountUsername';

export interface ProfileDraft {
  fullName: string;
  username: string;
  phone: string;
  bio: string;
  role: string;
  website: string;
  userLocation: string;
  github: string;
  instagram: string;
  youtube: string;
  avatarUrl: string;
}

export function normalizeProfileDraft(draft: ProfileDraft): ProfileDraft {
  return {
    fullName: draft.fullName.trim(),
    username: normalizeAccountUsername(draft.username),
    phone: draft.phone.trim(),
    bio: draft.bio.trim(),
    role: draft.role.trim(),
    website: draft.website.trim(),
    userLocation: draft.userLocation.trim(),
    github: draft.github.trim(),
    instagram: draft.instagram.trim(),
    youtube: draft.youtube.trim(),
    avatarUrl: draft.avatarUrl.trim(),
  };
}

export function isProfileDraftDirty(
  current: ProfileDraft,
  baseline: ProfileDraft,
): boolean {
  const a = normalizeProfileDraft(current);
  const b = normalizeProfileDraft(baseline);
  return (
    a.fullName !== b.fullName ||
    a.username !== b.username ||
    a.phone !== b.phone ||
    a.bio !== b.bio ||
    a.role !== b.role ||
    a.website !== b.website ||
    a.userLocation !== b.userLocation ||
    a.github !== b.github ||
    a.instagram !== b.instagram ||
    a.youtube !== b.youtube ||
    a.avatarUrl !== b.avatarUrl
  );
}

/**
 * Top Save button rule:
 * - Hidden in View mode (`isEditing === false`)
 * - Hidden right after tapping Edit before any field changes (`isDirty === false`)
 * - Shown in the top header ONLY after the user modifies something (`isDirty === true`) or while saving
 */
export function shouldShowTopSaveButton(params: {
  isEditing: boolean;
  isDirty: boolean;
  saving?: boolean;
}): boolean {
  if (!params.isEditing) return false;
  return Boolean(params.isDirty || params.saving);
}

/**
 * Only persist account username via Supabase auth/user_profiles mutation when the
 * user actually changed their handle or does not have a saved handle yet.
 */
export function shouldPersistAccountUsername(params: {
  nextUsername: string;
  savedUsername?: string | null;
}): boolean {
  const cleanNext = normalizeAccountUsername(params.nextUsername);
  const cleanSaved = normalizeAccountUsername(params.savedUsername || '');
  if (!cleanSaved) return Boolean(cleanNext);
  return cleanNext !== cleanSaved;
}

export interface ProfileCompleteness {
  percent: number;
  completed: number;
  total: number;
  missingLabels: string[];
}

export function computeProfileCompleteness(draft: ProfileDraft): ProfileCompleteness {
  const normalized = normalizeProfileDraft(draft);
  const checks: { label: string; filled: boolean }[] = [
    { label: 'Profile photo', filled: Boolean(normalized.avatarUrl) },
    { label: 'Full name', filled: Boolean(normalized.fullName) },
    { label: 'Username', filled: normalized.username.length >= 3 },
    { label: 'Role', filled: Boolean(normalized.role) },
    { label: 'Bio', filled: normalized.bio.length >= 10 },
    { label: 'Location', filled: Boolean(normalized.userLocation) },
    { label: 'Phone', filled: normalized.phone.replace(/[^\d]/g, '').length >= 7 },
    {
      label: 'Social or website link',
      filled: Boolean(
        normalized.website ||
          normalized.instagram ||
          normalized.youtube ||
          normalized.github,
      ),
    },
  ];

  const completed = checks.filter((c) => c.filled).length;
  const total = checks.length;
  const percent = Math.round((completed / total) * 100);
  const missingLabels = checks.filter((c) => !c.filled).map((c) => c.label);

  return { percent, completed, total, missingLabels };
}
