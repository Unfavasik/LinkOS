import { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from './supabase';
import { useActiveUser } from './storage';
import {
  clearAdminCache,
  getCachedAdminRecord,
  setCachedAdminRecord,
  type AdminRecord,
} from './adminCache';

export type { AdminRecord };
export { clearAdminCache };

export type VerifyAdminResult =
  | { status: 'admin'; admin: AdminRecord }
  | { status: 'not_admin'; admin: null }
  | { status: 'error'; admin: null; reason: 'timeout' | 'network' };

/**
 * Verify whether the current Supabase session maps to an active `admins` row,
 * distinguishing transient timeout/network errors from a confirmed non-admin.
 */
export async function verifyAdminDetailed(
  _email: string | null | undefined,
  _userId?: string | null
): Promise<VerifyAdminResult> {
  // Fail closed. Never derive admin authority from client-supplied identity or
  // localStorage; use the email claim from the verified Supabase session.
  if (!isSupabaseConfigured || !supabase) {
    setCachedAdminRecord(null);
    return { status: 'not_admin', admin: null };
  }
  try {
    const queryPromise = (async (): Promise<VerifyAdminResult> => {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) {
        const msg = (authError.message || '').toLowerCase();
        const isTransient =
          authError.name === 'AuthRetryableFetchError' ||
          msg.includes('network') ||
          msg.includes('fetch') ||
          msg.includes('timeout');
        if (isTransient) {
          return { status: 'error', admin: null, reason: 'network' };
        }
        return { status: 'not_admin', admin: null };
      }
      const authenticatedEmail = authData.user?.email?.toLowerCase().trim();
      if (!authData.user || !authenticatedEmail) {
        return { status: 'not_admin', admin: null };
      }

      const { data, error } = await supabase
        .from('admins')
        .select('id, email, role, is_active, display_name, avatar_url')
        .eq('email', authenticatedEmail)
        .eq('is_active', true)
        .maybeSingle();
      if (error) throw error;
      const record = (data as AdminRecord | null) ?? (await redeemInvite(authenticatedEmail));
      return record
        ? { status: 'admin', admin: record }
        : { status: 'not_admin', admin: null };
    })();
    const timeoutPromise = new Promise<'timeout'>((resolve) =>
      setTimeout(() => resolve('timeout'), 4500)
    );
    const result = await Promise.race([queryPromise, timeoutPromise]);
    if (result === 'timeout') {
      return { status: 'error', admin: null, reason: 'timeout' };
    }
    if (result.status !== 'error') {
      setCachedAdminRecord(result.admin);
    }
    return result;
  } catch (error) {
    console.log('[v0] Supabase admin lookup failed:', error);
    return { status: 'error', admin: null, reason: 'network' };
  }
}

/**
 * Verify whether an email maps to an active record in the Supabase `admins` table.
 */
export async function verifyAdmin(
  email: string | null | undefined,
  userId?: string | null
): Promise<AdminRecord | null> {
  const result = await verifyAdminDetailed(email, userId);
  if (result.status === 'error') {
    setCachedAdminRecord(null);
    return null;
  }
  return result.admin;
}

/**
 * If the email has a pending admin invite, promote it into an active admins
 * row with the invited role and mark the invite accepted. Returns the new
 * admin record, or null when there is no pending invite.
 */
async function redeemInvite(_email: string): Promise<AdminRecord | null> {
  if (!supabase || !isSupabaseConfigured) return null;
  const { data, error } = await supabase.rpc('redeem_linkos_admin_invite');
  if (error || !data) {
    if (error) console.log('[v0] invite redemption:', error.message);
    return null;
  }
  const record = (Array.isArray(data) ? data[0] : data) as AdminRecord | undefined;
  if (!record) return null;
  return record;
}

export function getCachedAdmin(): AdminRecord | null {
  return getCachedAdminRecord();
}

/**
 * Where an authenticated user should land after sign-in/sign-up. Admins are
 * never sent to the user dashboard — they always go straight to the admin
 * panel, everywhere in the app.
 */
export async function resolvePostAuthRoute(
  email: string,
  userId?: string
): Promise<'/admin' | '/dashboard'> {
  const admin = await verifyAdmin(email, userId);
  return admin ? '/admin' : '/dashboard';
}

/** Update the signed-in admin's display name / avatar and refresh the cache.
 *  Matches by email — the stable identifier. Filtering by id silently matches
 *  zero rows when the admins row id drifts from the auth user id. */
export async function updateAdminProfile(
  admin: Pick<AdminRecord, 'id' | 'email'>,
  patch: { display_name?: string; avatar_url?: string | null }
): Promise<AdminRecord | null> {
  if (!isSupabaseConfigured || !supabase || !admin.email) return null;
  const safePatch: { display_name?: string; avatar_url?: string | null; updated_at: string } = {
    updated_at: new Date().toISOString(),
  };
  if (patch.display_name !== undefined) safePatch.display_name = patch.display_name;
  if (patch.avatar_url !== undefined) safePatch.avatar_url = patch.avatar_url;
  const { data, error } = await supabase
    .from('admins')
    .update(safePatch)
    .eq('email', admin.email.toLowerCase().trim())
    .select('id, email, role, is_active, display_name, avatar_url')
    .maybeSingle();
  if (error) {
    return null;
  }
  if (data) setCachedAdminRecord(data as AdminRecord);
  return (data as AdminRecord) ?? null;
}

/** Reactive flag for nav UI: true when the active user is a verified admin. */
export function useIsAdmin(): boolean {
  const activeUser = useActiveUser();
  const userKey = activeUser ? `${activeUser.id}:${activeUser.email}` : '';
  const [state, setState] = useState<{ userKey: string; isAdmin: boolean }>(() => ({
    userKey,
    isAdmin: Boolean(activeUser && getCachedAdminRecord()),
  }));

  useEffect(() => {
    let alive = true;
    if (!activeUser) {
      setState({ userKey: '', isAdmin: false });
      return;
    }
    setState({ userKey, isAdmin: false });
    verifyAdmin(activeUser.email, activeUser.id).then((record) => {
      if (alive) setState({ userKey, isAdmin: Boolean(record) });
    });
    return () => {
      alive = false;
    };
  }, [activeUser?.id, activeUser?.email, userKey]);

  return Boolean(activeUser) && state.userKey === userKey && state.isAdmin;
}
