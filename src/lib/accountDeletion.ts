import { volatileStorage } from './volatileStorage';
import { supabase, isSupabaseConfigured } from './supabase';
import { StorageService } from './storage';

export const DELETION_GRACE_DAYS = 7;

export interface AccountDeletionRequest {
  id: string;
  user_id: string;
  email: string | null;
  username: string | null;
  business_name: string | null;
  reason: string | null;
  details: string | null;
  status: 'pending' | 'cancelled' | 'completed';
  requested_at: string;
  scheduled_purge_at: string;
  cancelled_at?: string | null;
  completed_at?: string | null;
}

export const DELETION_REASONS = [
  { id: 'not_needed', label: 'My business is paused or no longer needs a page' },
  { id: 'switching', label: 'Switching to another platform or custom website' },
  { id: 'pricing', label: 'Plan pricing does not fit my budget right now' },
  { id: 'features', label: 'Missing a specific feature I need' },
  { id: 'privacy', label: 'I want my personal and business data removed' },
  { id: 'other', label: 'Other reason' },
] as const;

const LOCAL_KEY_PREFIX = 'linkos_account_deletion_req_v1:';

function readLocalRequest(userId: string): AccountDeletionRequest | null {
  try {
    const raw = volatileStorage.getItem(`${LOCAL_KEY_PREFIX}${userId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AccountDeletionRequest;
    if (parsed && parsed.status === 'pending') return parsed;
    return null;
  } catch {
    return null;
  }
}

function writeLocalRequest(userId: string, req: AccountDeletionRequest | null) {
  try {
    const key = `${LOCAL_KEY_PREFIX}${userId}`;
    if (!req) volatileStorage.removeItem(key);
    else volatileStorage.setItem(key, JSON.stringify(req));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function isMissingBackendObjectError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const code = error.code || '';
  const msg = (error.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === '42883' ||
    code === 'PGRST202' ||
    code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the function') ||
    msg.includes('schema cache')
  );
}

async function resolveCurrentUserId(): Promise<{ userId: string; email: string | null } | null> {
  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase.auth.getUser();
    if (data.user?.id) {
      return { userId: data.user.id, email: data.user.email ?? null };
    }
  }
  const active = StorageService.getActiveUser();
  if (active?.id) {
    return { userId: active.id, email: active.email || null };
  }
  return null;
}

export async function getMyAccountDeletionRequest(): Promise<AccountDeletionRequest | null> {
  const actor = await resolveCurrentUserId();
  if (!actor) return null;

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('account_deletion_requests')
      .select('*')
      .eq('user_id', actor.userId)
      .eq('status', 'pending')
      .order('requested_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!error && data) {
      const record = data as AccountDeletionRequest;
      writeLocalRequest(actor.userId, record);
      return record;
    }

    if (!error && !data) {
      writeLocalRequest(actor.userId, null);
      return null;
    }

    if (!isMissingBackendObjectError(error)) {
      throw new Error(error?.message || 'Could not load your account deletion request status.');
    }
  }

  return readLocalRequest(actor.userId);
}

export async function submitAccountDeletionRequest(input: {
  reason: string;
  details?: string;
}): Promise<AccountDeletionRequest> {
  const actor = await resolveCurrentUserId();
  if (!actor) {
    throw new Error('Please sign in to submit an account deletion request.');
  }

  const cleanReason = input.reason.trim().slice(0, 160);
  const cleanDetails = (input.details || '').trim().slice(0, 1000);

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('request_account_deletion', {
      p_reason: cleanReason || null,
      p_details: cleanDetails || null,
    });

    if (!error && data) {
      const record = data as AccountDeletionRequest;
      writeLocalRequest(actor.userId, record);
      return record;
    }

    if (error) {
      throw new Error(error.message || 'Could not schedule account deletion. Please try again.');
    }
  }

  if (isSupabaseConfigured) {
    throw new Error('Account deletion service is unavailable. No local-only request was created.');
  }

  const existing = readLocalRequest(actor.userId);
  if (existing) return existing;

  const profile = await StorageService.getCurrentUserProfile().catch(() => null);
  const now = new Date();
  const scheduled = new Date(now.getTime() + DELETION_GRACE_DAYS * 24 * 60 * 60 * 1000);
  const localReq: AccountDeletionRequest = {
    id: `del_${now.getTime().toString(36)}`,
    user_id: actor.userId,
    email: actor.email || profile?.email || null,
    username: profile?.username || null,
    business_name: profile?.business_name || null,
    reason: cleanReason || null,
    details: cleanDetails || null,
    status: 'pending',
    requested_at: now.toISOString(),
    scheduled_purge_at: scheduled.toISOString(),
  };
  writeLocalRequest(actor.userId, localReq);
  return localReq;
}

export async function cancelAccountDeletionRequest(): Promise<void> {
  const actor = await resolveCurrentUserId();
  if (!actor) {
    throw new Error('Please sign in to cancel your deletion request.');
  }

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.rpc('cancel_account_deletion');
    if (!error) {
      writeLocalRequest(actor.userId, null);
      return;
    }
    throw new Error(error.message || 'Could not cancel the deletion request.');
  }

  if (isSupabaseConfigured) throw new Error('Account deletion service is unavailable.');
  writeLocalRequest(actor.userId, null);
}

export function getDeletionCountdown(scheduledPurgeAt: string): {
  daysRemaining: number;
  hoursRemaining: number;
  formattedDate: string;
  isDue: boolean;
} {
  const target = new Date(scheduledPurgeAt);
  if (Number.isNaN(target.getTime())) {
    return {
      daysRemaining: 0,
      hoursRemaining: 0,
      formattedDate: 'pending confirmation',
      isDue: false,
    };
  }
  const diffMs = target.getTime() - Date.now();
  const formattedDate = target.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  if (diffMs <= 0) {
    return {
      daysRemaining: 0,
      hoursRemaining: 0,
      formattedDate,
      isDue: true,
    };
  }

  const totalHours = Math.ceil(diffMs / (1000 * 60 * 60));
  const daysRemaining = Math.floor(totalHours / 24);
  const hoursRemaining = totalHours % 24;

  return {
    daysRemaining,
    hoursRemaining,
    formattedDate,
    isDue: false,
  };
}
