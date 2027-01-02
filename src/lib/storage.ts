import { useEffect, useState } from 'react';
import { mutate as mutateSWR } from 'swr';
import { PlanTier, Profile, Product, LinkItem, AnalyticsEvent, AnalyticsSummary, Customer, Order, EventType, QueueEntry, QueueEntryStatus } from '../types';
import { DEMO_PROFILE, DEMO_PRODUCTS, DEMO_LINKS, DEMO_ANALYTICS_EVENTS, DEMO_CUSTOMERS, DEMO_ORDERS } from '../data/demoData';
import { supabase, isSupabaseConfigured, supabaseUrl, supabaseAnonKey } from './supabase';
import { volatileStorage, supabaseAuthStorage } from './volatileStorage';
import { readPersistedSupabaseSessionUser } from './authSession';
import {
  ensureWebp,
  getMaxRawImageBytes,
  hasValidImageMagicBytes,
  hasValidVideoMagicBytes,
  isSupportedImageFile,
} from './imageConvert';
import { toUserProfilesRow, applyUserProfilesRow, type UserProfileRow } from './userProfiles';
import { getDeterministicJonnaAvatar } from './avatars';
import { clearAdminCache } from './adminCache';
import {
  getLivePlanEntitlements,
  normalizePlanTier,
  PlanLimitError,
  sanitizeProductForPlan,
  sanitizeProfileForPlan,
} from './planLimits';
import { getTemplateById } from '../data/templates';
import { fetchTemplateOverrides, isProTemplate, mergeTemplate } from './templateService';
import { buildOrderInsertCandidates, dedupeSortOrdersDesc } from './orderScope';
import {
  buildSocialLinksOnboardingFallback,
  normalizeSignupOnboarding,
} from './signupOnboarding';
import {
  extractMetadataDisplayName,
  extractMetadataUsername,
  formatAccountHandle,
  normalizeAccountUsername,
  validateAccountUsername,
} from './accountUsername';

const STORAGE_KEYS = {
  PROFILES: 'linkos_profiles_v1',
  PRODUCTS: 'linkos_products_v1',
  LINKS: 'linkos_links_v1',
  EVENTS: 'linkos_events_v1',
  CUSTOMERS: 'linkos_customers_v1',
  ORDERS: 'linkos_orders_v1',
  ACTIVE_USER: 'linkos_active_user_v1',
  QUEUE: 'linkos_queue_v1',
  USERS: 'linkos_users_v1',
};

// Seed initial demo data if empty
function initializeVolatileStorage() {
  if (typeof window === 'undefined') return;

  if (!volatileStorage.getItem(STORAGE_KEYS.PROFILES)) {
    volatileStorage.setItem(STORAGE_KEYS.PROFILES, JSON.stringify([DEMO_PROFILE]));
  }
  if (!volatileStorage.getItem(STORAGE_KEYS.PRODUCTS)) {
    volatileStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(DEMO_PRODUCTS));
  }
  if (!volatileStorage.getItem(STORAGE_KEYS.LINKS)) {
    volatileStorage.setItem(STORAGE_KEYS.LINKS, JSON.stringify(DEMO_LINKS));
  }
  if (!volatileStorage.getItem(STORAGE_KEYS.EVENTS)) {
    volatileStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(DEMO_ANALYTICS_EVENTS));
  }
  if (!volatileStorage.getItem(STORAGE_KEYS.CUSTOMERS)) {
    volatileStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(DEMO_CUSTOMERS));
  }
  if (!volatileStorage.getItem(STORAGE_KEYS.ORDERS)) {
    volatileStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(DEMO_ORDERS));
  }
  // NOTE: ACTIVE_USER is intentionally never seeded — visitors start logged
  // out and only a real login/signup sets the active user.
}

initializeVolatileStorage();

export interface ActiveUser {
  id: string;
  email: string;
  business_name?: string;
  username?: string;
  plan?: string;
}

/* XHR upload so callers get real byte progress — supabase-js's fetch-based
   upload cannot report progress events. Mirrors storage.upload() headers. */
async function uploadWithProgress(
  bucket: string,
  path: string,
  body: Blob,
  onProgress?: (pct: number) => void,
  contentType?: string,
): Promise<void> {
  if (!supabase) throw new Error('storage not configured');
  const token = (await supabase.auth.getSession()).data.session?.access_token ?? supabaseAnonKey;
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${supabaseUrl}/storage/v1/object/${bucket}/${path}`);
    xhr.setRequestHeader('apikey', supabaseAnonKey);
    xhr.setRequestHeader('authorization', `Bearer ${token}`);
    // Upload paths include a timestamp and random suffix, so overwrite is not needed.
    // Avoiding upsert keeps new uploads on the INSERT policy path only.
    xhr.setRequestHeader('cache-control', '3600');
    if (contentType) xhr.setRequestHeader('content-type', contentType);
    if (onProgress) {
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
      };
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
        return;
      }

      let message = `Upload failed (${xhr.status})`;
      try {
        const payload = JSON.parse(xhr.responseText) as { message?: unknown; error?: unknown };
        const serverMessage = payload.message ?? payload.error;
        if (typeof serverMessage === 'string' && serverMessage.trim()) {
          message = serverMessage.trim();
        }
      } catch {
        // Keep the status-only fallback when Storage returns a non-JSON response.
      }
      reject(new Error(message));
    };
    xhr.onerror = () => reject(new Error('Upload failed'));
    xhr.send(body);
  });
}

const activeUserListeners = new Set<(user: ActiveUser | null) => void>();

export function useActiveUser(): ActiveUser | null {
  const [user, setUser] = useState<ActiveUser | null>(() => StorageService.getActiveUser());

  useEffect(() => {
    setUser(StorageService.getActiveUser());
    return StorageService.subscribeActiveUser(setUser);
  }, []);

  return user;
}

// Only these fields exist on public.profiles. Account username and a few UI-only
// profile properties belong to user_profiles or local presentation state.
const PROFILE_DB_FIELDS = [
  'id',
  'user_id',
  'business_name',
  'username',
  'category',
  'description',
  'logo_url',
  'cover_url',
  'avatar_url',
  'bio',
  'github',
  'business_hours',
  'gallery',
  'stats',
  'service_tags',
  'twitter',
  'phone',
  'whatsapp',
  'whatsapp_message',
  'email',
  'website',
  'address',
  'city',
  'state',
  'country',
  'theme',
  'accent_color',
  'button_style',
  'font_family',
  'theme_mode',
  'template_id',
  'layout',
  'whatsapp_enabled',
  'instagram',
  'facebook',
  'youtube',
  'google_maps_url',
  'custom_links',
  'queue_enabled',
  'services',
  'service_details',
  'reviews',
  'social_links',
  'quick_actions',
  'pin_code',
  'is_published',
  'updated_at',
] as const;

function toProfileDatabaseRow(profile: Profile): Record<string, unknown> {
  const values = profile as unknown as Record<string, unknown>;
  return Object.fromEntries(
    PROFILE_DB_FIELDS
      .filter((field) => values[field] !== undefined)
      .map((field) => [field, values[field]]),
  );
}

export const StorageService = {
  // --- AUTH / USER ---
  subscribeActiveUser(listener: (user: ActiveUser | null) => void): () => void {
    activeUserListeners.add(listener);
    return () => {
      activeUserListeners.delete(listener);
    };
  },

  getActiveUser(): ActiveUser | null {
    try {
      const data = volatileStorage.getItem(STORAGE_KEYS.ACTIVE_USER);
      if (data) return JSON.parse(data);
      // Synchronously recover the signed-in user from Supabase's persisted
      // browser session so reloads and public<->dashboard navigation never
      // flash logged-out or kick users back to /login.
      if (isSupabaseConfigured) {
        const persisted = readPersistedSupabaseSessionUser(supabaseAuthStorage);
        if (persisted) {
          volatileStorage.setItem(STORAGE_KEYS.ACTIVE_USER, JSON.stringify(persisted));
          return persisted;
        }
      }
      return null;
    } catch {
      return null;
    }
  },

  setActiveUser(user: ActiveUser | null) {
    const previous = this.getActiveUser();
    const identityChanged =
      (previous?.id ?? null) !== (user?.id ?? null) ||
      (previous?.email?.toLowerCase() ?? null) !== (user?.email?.toLowerCase() ?? null);
    const planChanged = (previous?.plan ?? null) !== (user?.plan ?? null);
    const usernameChanged = (previous?.username ?? null) !== (user?.username ?? null);
    if (!user) {
      volatileStorage.removeItem(STORAGE_KEYS.ACTIVE_USER);
    } else {
      volatileStorage.setItem(STORAGE_KEYS.ACTIVE_USER, JSON.stringify(user));
    }
    // A different account must never inherit the previous account's cached
    // admin verification.
    if (identityChanged) clearAdminCache();
    if (identityChanged || planChanged || usernameChanged) {
      const next = this.getActiveUser();
      activeUserListeners.forEach((listener) => {
        try {
          listener(next);
        } catch {
          // Ignore listener errors so auth state updates complete
        }
      });
    }
  },

  setUserPlan(plan: string) {
    void plan;
    throw new Error('Plan changes cannot be made here.');
  },

  async updateUserPlan(plan: string): Promise<PlanTier> {
    // Paid entitlements are authoritative in Supabase and must only be
    // changed by a verified billing webhook or the manager-only RPC. Keeping
    // this method non-mutating prevents DevTools/volatileStorage/API tampering.
    void plan;
    const current = normalizePlanTier(this.getActiveUser()?.plan);
    throw new Error(`Plan changes are managed through billing. Current plan: ${current}.`);
  },

  loginDemoUser(): Profile {
    const user: ActiveUser = {
      id: 'user_anant_1',
      email: 'hello@urbanbrewcafe.in',
      business_name: 'Urban Brew Café',
      username: 'anant',
    };
    this.setActiveUser(user);
    return DEMO_PROFILE;
  },

  loginUser(identifier: string, _password?: string): { user: ActiveUser; profile: Profile; isAdmin: boolean } {
    const cleanId = identifier.trim().toLowerCase();

    // 1. Demo User
    if (cleanId === 'anant' || cleanId === 'hello@urbanbrewcafe.in' || cleanId === 'demo' || cleanId === 'cafe') {
      const profile = this.loginDemoUser();
      const user = this.getActiveUser()!;
      return { user, profile, isAdmin: false };
    }

    // 2. Existing Local Profile match by email or username or phone
    const profilesStr = volatileStorage.getItem(STORAGE_KEYS.PROFILES);
    const profiles: Profile[] = profilesStr ? JSON.parse(profilesStr) : [DEMO_PROFILE];
    const existingProfile = profiles.find(
      (p) =>
        (p.email && p.email.toLowerCase() === cleanId) ||
        (p.username && p.username.toLowerCase() === cleanId) ||
        (p.phone && p.phone.replace(/\D/g, '') === cleanId.replace(/\D/g, ''))
    );

    if (existingProfile) {
      const user: ActiveUser = {
        id: existingProfile.user_id,
        email: existingProfile.email || cleanId,
        business_name: existingProfile.business_name,
        username: existingProfile.username,
        plan: existingProfile.plan,
      };
      this.setActiveUser(user);
      return { user, profile: existingProfile, isAdmin: false };
    }

    // 4. Create new user & profile
    const usernameSlug = cleanId.includes('@')
      ? cleanId.split('@')[0].replace(/[^a-z0-9]/g, '')
      : cleanId.replace(/[^a-z0-9]/g, '');
    const cleanUsername = usernameSlug || `user${Math.floor(1000 + Math.random() * 9000)}`;
    const businessName = cleanUsername.charAt(0).toUpperCase() + cleanUsername.slice(1);

    const user: ActiveUser = {
      id: `user_${Date.now()}`,
      email: cleanId.includes('@') ? cleanId : `${cleanUsername}@linkos.local`,
      business_name: businessName,
      username: cleanUsername,
      plan: 'free',
    };
    this.setActiveUser(user);

    const newProfile: Profile = {
      id: `profile_${user.id}`,
      user_id: user.id,
      business_name: businessName,
      username: cleanUsername,
      category: 'General Business',
      description: `Welcome to ${businessName}.`,
      logo_url: '/images/cafe/logo.webp',
      avatar_url: getDeterministicJonnaAvatar(user.id || user.email || cleanUsername),
      phone: !cleanId.includes('@') ? cleanId : '',
      whatsapp: !cleanId.includes('@') ? cleanId : '',
      email: user.email,
      website: '',
      address: '',
      city: 'Local City',
      state: 'State',
      country: 'India',
      theme: 'neutral',
      accent_color: '#2563EB',
      button_style: 'rounded',
      font_family: 'inter',
      plan: 'free',
      verified: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    this.saveProfileLocal(newProfile);
    return { user, profile: newProfile, isAdmin: false };
  },

  logout() {
    this.setActiveUser(null);
    void mutateSWR(() => true, undefined, { revalidate: false });
    if (isSupabaseConfigured && supabase) {
      supabase.auth.signOut().catch(() => {});
    }
    // Remove persisted Supabase auth keys synchronously so immediate route
    // checks do not re-hydrate a signed-out session while signOut() finishes.
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < supabaseAuthStorage.length; i++) {
        const k = supabaseAuthStorage.key(i);
        if (k && (/^sb-[a-z0-9-]+-auth-token(?:-.+)?$/i.test(k) || k === 'supabase.auth.token')) {
          keysToRemove.push(k);
        }
      }
      for (const k of keysToRemove) {
        supabaseAuthStorage.removeItem(k);
      }
    } catch {
      // Ignore storage access errors in private browsing
    }
  },

  // --- PROFILES ---
  async getProfileByUsername(username: string): Promise<Profile | null> {
    const cleanUsername = username.toLowerCase().trim();

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('public_profiles')
        .select('*')
        .ilike('username', cleanUsername)
        .maybeSingle();

      if (error) {
        if (error.code === 'PGRST116') return null;
        if (error instanceof Error) throw error;
        throw new Error((error as { message?: string }).message || 'Failed to load profile');
      }
      // Never render a locally cached public profile in production when the
      // database is configured; the database is the source of truth.
      return (data as Profile) || null;
    }

    try {
      const profilesStr = volatileStorage.getItem(STORAGE_KEYS.PROFILES);
      const profiles: Profile[] = profilesStr ? JSON.parse(profilesStr) : [DEMO_PROFILE];
      const found = profiles.find((p) => p.username.toLowerCase() === cleanUsername);
      return found || null;
    } catch {
      return cleanUsername === 'anant' ? DEMO_PROFILE : null;
    }
  },

  async getCurrentUserProfile(): Promise<Profile | null> {
    const user = this.getActiveUser();
    if (!user) return null;

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();

        if (!error && data) {
          const remote = data as Profile;
          // Fill only fields absent from the profiles row (remoteVal === undefined),
          // never resurrecting intentionally cleared empty strings or nulls from cache.
          // UI-only fields like show_branding are overlaid from user_profiles below.
          const local = this.findLocalProfile(user);
          const merged: Profile = { ...remote };
          if (local) {
            for (const [key, localVal] of Object.entries(local)) {
              if (key === 'show_branding') continue;
              const remoteVal = (remote as unknown as Record<string, unknown>)[key];
              const isMissingColumn = remoteVal === undefined;
              const hasLocal =
                localVal !== undefined && localVal !== null && localVal !== '';
              if (isMissingColumn && hasLocal) {
                (merged as unknown as Record<string, unknown>)[key] = localVal;
              }
            }
          }
          // Signup record is the source of truth for identity fields.
          if (!merged.email && user.email) merged.email = user.email;
          if (!merged.business_name && user.business_name) merged.business_name = user.business_name;
          // Keep active user's plan aligned with the authoritative database plan.
          const remotePlan = normalizePlanTier(merged.plan);
          merged.plan = remotePlan;
          if (user.plan !== remotePlan && this.getActiveUser()?.id === user.id) {
            this.setActiveUser({ ...user, plan: remotePlan });
          }
          // Overlay the user_profiles row (account username, avatar, role, location, social links).
          const userRow = await this.getUserUserProfile(user.id);
          const hydrated = userRow ? applyUserProfilesRow(merged, userRow) : merged;
          if (!hydrated.account_username && user.username) {
            hydrated.account_username = normalizeAccountUsername(user.username) || undefined;
          }
          if (
            hydrated.account_username &&
            hydrated.account_username !== user.username &&
            this.getActiveUser()?.id === user.id
          ) {
            this.setActiveUser({ ...user, plan: remotePlan, username: hydrated.account_username });
          }
          return hydrated;
        }
      } catch (err) {
        console.warn('Supabase getProfile failed, using local store:', err);
      }
    }

    try {
      const profilesStr = volatileStorage.getItem(STORAGE_KEYS.PROFILES);
      const profiles: Profile[] = profilesStr ? JSON.parse(profilesStr) : [DEMO_PROFILE];
      const match = profiles.find((p) => p.user_id === user.id);
      if (match) {
        if (isSupabaseConfigured && supabase) {
          void this.saveProfile(match, { skipExistingLookup: true }).catch(() => undefined);
        }
        return match;
      }

      const isDemoUser = user.id === 'user_anant_1';
      if (isDemoUser) return DEMO_PROFILE;

      // Auto-initialize profile for authenticated user so they aren't booted out
      const defaultProfile: Profile = {
        id: `profile_${user.id}`,
        user_id: user.id,
        business_name: user.business_name || (user.email ? user.email.split('@')[0] : 'My Business'),
        username: user.username || (user.email ? user.email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '') : `user_${Date.now()}`),
        category: 'General Business',
        description: `Welcome to ${user.business_name || 'our business'}.`,
        logo_url: '/images/cafe/logo.webp',
        avatar_url: getDeterministicJonnaAvatar(user.id || user.email || user.username),
        phone: '',
        whatsapp: '',
        email: user.email || '',
        website: '',
        address: '',
        city: 'Local City',
        state: 'State',
        country: 'India',
        theme: 'neutral',
        accent_color: '#2563EB',
        button_style: 'rounded',
        font_family: 'inter',
        plan: 'free',
        verified: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      profiles.push(defaultProfile);
      volatileStorage.setItem(STORAGE_KEYS.PROFILES, JSON.stringify(profiles));
      // Sync to Supabase in the background without recursively calling getCurrentUserProfile.
      if (isSupabaseConfigured && supabase) {
        void this.saveProfile(defaultProfile, { skipExistingLookup: true }).catch(() => undefined);
      }
      return defaultProfile;
    } catch {
      return user.id === 'user_anant_1' ? DEMO_PROFILE : null;
    }
  },

  findLocalProfile(user: ActiveUser): Profile | null {
    try {
      const profilesStr = volatileStorage.getItem(STORAGE_KEYS.PROFILES);
      const profiles: Profile[] = profilesStr ? JSON.parse(profilesStr) : [];
      return profiles.find((p) => p.user_id === user.id) || null;
    } catch {
      return null;
    }
  },

  async checkAccountUsernameAvailabilityFast(
    username: string,
    options?: { currentUsername?: string | null; ownProfileUsername?: string | null },
  ): Promise<boolean> {
    const validation = validateAccountUsername(username);
    if (!validation.ok) return false;
    const clean = validation.clean;

    const currentClean = options?.currentUsername
      ? normalizeAccountUsername(options.currentUsername)
      : '';
    if (currentClean && clean === currentClean) return true;

    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Could not check username availability right now.');
    }

    const { data, error } = await supabase.rpc('check_username_available', {
      p_username: clean,
    });
    if (error) throw error;
    return data === true;
  },

  async checkAccountUsernameAvailability(
    username: string,
    options?: { currentUsername?: string | null; ownProfileUsername?: string | null },
  ): Promise<boolean> {
    try {
      return await this.checkAccountUsernameAvailabilityFast(username, options);
    } catch {
      return false;
    }
  },

  async suggestAvailableAccountUsernames(base: string): Promise<string[]> {
    const clean = base.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/^-+|-+$/g, '').slice(0, 26);
    const candidates = [`${clean}-2`, `${clean}-3`, `${clean}-official`, `${clean}-bd`, `${clean}-online`];
    const available: string[] = [];
    for (const candidate of candidates) {
      if (await this.checkAccountUsernameAvailability(candidate)) available.push(candidate);
      if (available.length >= 3) break;
    }
    return available;
  },

  /**
   * Resolves the signed-in user's account username and safe display handle
   * (always preferring @username and never exposing raw Gmail).
   */
  async resolveViewerIdentity(authUser: {
    id: string;
    email?: string | null;
    user_metadata?: Record<string, unknown> | null;
  }): Promise<{
    id: string;
    username: string;
    displayName: string;
    handle: string;
  }> {
    let accountUsername = extractMetadataUsername(authUser.user_metadata);
    let displayName = extractMetadataDisplayName(authUser.user_metadata);
    let pageUsername = '';

    const active = this.getActiveUser();
    if (!accountUsername && active?.id === authUser.id && active.username) {
      accountUsername = normalizeAccountUsername(active.username);
    }

    if (isSupabaseConfigured && supabase) {
      try {
        const { data: upRow } = await supabase
          .from('user_profiles')
          .select('username, display_name')
          .eq('user_id', authUser.id)
          .maybeSingle();
        if (upRow?.username) {
          accountUsername = normalizeAccountUsername(String(upRow.username));
        }
        if (upRow?.display_name && !String(upRow.display_name).includes('@')) {
          displayName = String(upRow.display_name).trim();
        }
      } catch {
        // Best-effort lookup; fall through to profiles/metadata fallback
      }

      if (!accountUsername) {
        try {
          const { data: profRow } = await supabase
            .from('profiles')
            .select('username, business_name')
            .eq('user_id', authUser.id)
            .maybeSingle();
          if (profRow?.username) {
            pageUsername = normalizeAccountUsername(String(profRow.username));
          }
          if (!displayName && profRow?.business_name && !String(profRow.business_name).includes('@')) {
            displayName = String(profRow.business_name).trim();
          }
        } catch {
          // Ignore fallback errors
        }
      }
    }

    if (accountUsername && active?.id === authUser.id && active.username !== accountUsername) {
      this.setActiveUser({ ...active, username: accountUsername });
    }

    const handle = formatAccountHandle({
      accountUsername,
      pageUsername,
      displayName,
      fallback: 'Linkos Member',
    });

    return {
      id: authUser.id,
      username: accountUsername || pageUsername,
      displayName,
      handle,
    };
  },

  /**
   * Validates and persists a user's account username in Supabase
   * (public.user_profiles.username + auth.users metadata + active session cache).
   */
  async updateAccountUsername(
    userId: string,
    rawUsername: string,
    options?: { currentUsername?: string | null; ownProfileUsername?: string | null; displayName?: string | null; email?: string | null },
  ): Promise<string> {
    const validation = validateAccountUsername(rawUsername);
    if (!validation.ok) {
      throw new Error(validation.error);
    }
    const clean = validation.clean;
    const currentClean = options?.currentUsername
      ? normalizeAccountUsername(options.currentUsername)
      : '';

    if (isSupabaseConfigured && supabase) {
      let authUser = (await supabase.auth.getUser().catch(() => ({ data: { user: null } }))).data
        ?.user;
      if (!authUser) {
        const { data: sessionData } = await supabase.auth
          .getSession()
          .catch(() => ({ data: { session: null } }));
        authUser = sessionData?.session?.user ?? null;
      }
      if (!authUser || authUser.id !== userId) {
        throw new Error('Please sign in again to update your username.');
      }

      if (clean !== currentClean) {
        const available = await this.checkAccountUsernameAvailabilityFast(clean, {
          currentUsername: currentClean,
          ownProfileUsername: options?.ownProfileUsername,
        });
        if (!available) {
          throw new Error('This username is already taken. Please choose another one.');
        }
      }

      const now = new Date().toISOString();
      const { data: existingRow, error: lookupError } = await supabase
        .from('user_profiles')
        .select('user_id')
        .eq('user_id', userId)
        .maybeSingle();

      if (lookupError) {
        throw new Error('Could not verify your account profile. Please try again.');
      }

      const mutation = existingRow
        ? await supabase
            .from('user_profiles')
            .update({ username: clean, updated_at: now })
            .eq('user_id', userId)
            .select('username')
            .single()
        : await supabase
            .from('user_profiles')
            .upsert(
              {
                user_id: userId,
                username: clean,
                email: options?.email || authUser.email || null,
                display_name: options?.displayName || null,
                role: 'user',
                updated_at: now,
              },
              { onConflict: 'user_id' },
            )
            .select('username')
            .single();

      if (mutation.error) {
        if (
          mutation.error.code === '23505' ||
          /duplicate key|unique constraint|already taken/i.test(mutation.error.message || '')
        ) {
          throw new Error('This username is already taken. Please choose another one.');
        }
        if (mutation.error.code === 'P0001' && mutation.error.message) {
          throw new Error(mutation.error.message);
        }
        throw new Error(mutation.error.message || 'Could not update username.');
      }

      // Mirror into Supabase auth metadata (best-effort) so session listeners stay in sync
      try {
        await supabase.auth.updateUser({ data: { username: clean } });
      } catch {
        // Non-blocking: public.user_profiles is already updated
      }
    }

    const active = this.getActiveUser();
    if (active && active.id === userId) {
      this.setActiveUser({ ...active, username: clean });
      const localProfile = this.findLocalProfile(active);
      if (localProfile) {
        this.saveProfileLocal({ ...localProfile, account_username: clean });
      }
    }

    return clean;
  },

  async checkUsernameAvailability(
    username: string,
    currentProfileId?: string,
    options?: { skipWebsiteCheck?: boolean; excludeWebsiteId?: string },
  ): Promise<boolean> {
    const clean = username.toLowerCase().trim().replace(/[^a-z0-9_-]/g, '');
    if (!clean || clean.length < 4) return false;

    // Reserved system routes
    const reserved = [
      'dashboard', 'login', 'signup', 'onboarding', 'api', 'admin', 'auth', 'settings',
      'templates', 'pricing', 'site', 'features', 'about', 'contact', 'support', 'help',
      'legal', 'privacy', 'terms', 'feedback',
    ];
    if (reserved.includes(clean)) return false;

    if (isSupabaseConfigured && supabase) {
      // 1. Check profiles table (RPC first, then public_profiles fallback)
      let profileChecked = false;
      try {
        const { data, error } = await supabase.rpc('is_linkos_username_available', {
          p_username: clean,
          p_current_profile_id: currentProfileId ?? null,
        });
        if (!error && typeof data === 'boolean') {
          profileChecked = true;
          if (!data) return false;
        }
      } catch {
        // Try secondary public_profiles lookup below
      }

      if (!profileChecked) {
        try {
          const { data: pubRows, error: pubErr } = await supabase
            .from('public_profiles')
            .select('id')
            .ilike('username', clean)
            .limit(5);
          if (!pubErr && Array.isArray(pubRows)) {
            profileChecked = true;
            const taken = currentProfileId
              ? pubRows.some((row) => row.id !== currentProfileId)
              : pubRows.length > 0;
            if (taken) return false;
          }
        } catch {
          // Continue to local fallback if needed
        }
      }

      // 2. Also check websites slugs so no profile username can collide with an existing website slug
      if (!options?.skipWebsiteCheck) {
        let websiteChecked = false;
        try {
          const { data: slugFree, error: slugErr } = await supabase.rpc('is_linkos_slug_available', {
            p_slug: clean,
          });
          if (!slugErr && typeof slugFree === 'boolean') {
            websiteChecked = true;
            if (!slugFree) {
              if (options?.excludeWebsiteId) {
                const { data: ownRow } = await supabase
                  .from('websites')
                  .select('id, slug')
                  .eq('id', options.excludeWebsiteId)
                  .maybeSingle();
                if (!ownRow || String(ownRow.slug || '').toLowerCase() !== clean) {
                  return false;
                }
              } else {
                return false;
              }
            }
          }
        } catch {
          // Fallback to public_websites lookup below
        }

        if (!websiteChecked) {
          try {
            const { data: siteRows, error: siteErr } = await supabase
              .from('public_websites')
              .select('id')
              .ilike('slug', clean)
              .limit(5);
            if (!siteErr && Array.isArray(siteRows)) {
              const taken = options?.excludeWebsiteId
                ? siteRows.some((row) => row.id !== options.excludeWebsiteId)
                : siteRows.length > 0;
              if (taken) return false;
            }
          } catch {
            // Ignore secondary lookup error
          }
        }
      }

      if (profileChecked) return true;
    }

    const profilesStr = volatileStorage.getItem(STORAGE_KEYS.PROFILES);
    const profiles: Profile[] = profilesStr ? JSON.parse(profilesStr) : [DEMO_PROFILE];
    const existing = profiles.find(
      (p) => p.username.toLowerCase() === clean && p.id !== currentProfileId
    );
    return !existing;
  },

  async suggestAvailableUsernames(base: string, currentProfileId?: string): Promise<string[]> {
    const clean = base
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 20);
    if (!clean) return [];
    const randChars = () => {
      const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
      let out = '';
      for (let i = 0; i < 4; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
      return out;
    };
    const candidates = [
      `${clean}-2`,
      `${clean}-3`,
      `${clean}-official`,
      `${clean}-hq`,
      `${clean}-app`,
      `${clean}-${randChars()}`,
      `${clean}-${randChars()}`,
    ];
    const available: string[] = [];
    for (const candidate of candidates) {
      if (candidate.length >= 4 && (await this.checkUsernameAvailability(candidate, currentProfileId))) {
        available.push(candidate);
      }
      if (available.length >= 3) break;
    }
    return available;
  },

  async saveProfile(
    profile: Profile,
    options?: { skipExistingLookup?: boolean },
  ): Promise<Profile> {
  let existing: Profile | null = null;
  if (!options?.skipExistingLookup) {
    const activeUser = this.getActiveUser();
    if (isSupabaseConfigured && supabase && activeUser?.id) {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', activeUser.id)
          .maybeSingle();
        if (!error && data) {
          existing = data as Profile;
        }
      } catch {
        // Fall back to local cache below
      }
    }
    if (!existing && activeUser) {
      existing = this.findLocalProfile(activeUser);
    }
  }
  const authoritativePlan = normalizePlanTier(existing?.plan || this.getActiveUser()?.plan || profile.plan);
  const entitlements = await getLivePlanEntitlements(authoritativePlan);

  if (profile.template_id && profile.template_id !== existing?.template_id) {
    const baseTpl = getTemplateById(profile.template_id);
    if (baseTpl) {
      const overrides = await fetchTemplateOverrides().catch(
        (): Awaited<ReturnType<typeof fetchTemplateOverrides>> => ({}),
      );
      const mergedTpl = mergeTemplate(baseTpl, overrides[baseTpl.id]);
      if (isProTemplate(mergedTpl) && !entitlements.canUsePremiumTemplates) {
        throw new PlanLimitError(
          `The ${mergedTpl.name} template requires the Starter or Pro plan.`,
          'PREMIUM_TEMPLATE',
          'starter',
        );
      }
    }
  }

  // Only allow URL username changes if plan permits custom domain handles (or on initial setup)
  if (
    existing?.username &&
    profile.username &&
    profile.username.toLowerCase() !== existing.username.toLowerCase() &&
    !entitlements.canUseCustomDomain
  ) {
    profile = { ...profile, username: existing.username };
  }

  // Enforce global uniqueness whenever username is newly set or changed
  if (!options?.skipExistingLookup && profile.username) {
    const cleanUsername = profile.username.toLowerCase().trim();
    const existingUsername = existing?.username?.toLowerCase().trim() || '';
    if (cleanUsername !== existingUsername) {
      if (cleanUsername.length < 4) {
        throw new Error('Page address must be at least 4 characters.');
      }
      const isFree = await this.checkUsernameAvailability(cleanUsername, existing?.id || profile.id);
      if (!isFree) {
        throw new Error('This page address is already taken. Please choose another one.');
      }
      profile = { ...profile, username: cleanUsername };
    }
  }

  // When switching templates, allow the template's own design tokens; otherwise enforce advanced customization lock
  const designBaseline =
    existing && existing.template_id === profile.template_id ? existing : null;
  const sanitized = sanitizeProfileForPlan(profile, entitlements, designBaseline);
  sanitized.updated_at = new Date().toISOString();

  if (isSupabaseConfigured && supabase) {
  try {
  const { data, error } = await supabase
    .from('profiles')
    .upsert(toProfileDatabaseRow(sanitized))
    .select()
    .single();
  if (error && (error.code === '23505' || /duplicate key|unique constraint/i.test(error.message || ''))) {
  throw new Error('This page address is already taken. Please choose another one.');
  }
  if (error && error.code === 'P0001' && error.message) {
  throw new Error(error.message);
  }
  if (error) {
    throw new Error(error.message || 'Could not update profile.');
  }
  if (!error && data) {
  const mergedSaved: Profile = {
    ...(data as Profile),
    account_username: profile.account_username ?? existing?.account_username,
  };
  const brandingChanged =
    typeof profile.show_branding === 'boolean' &&
    profile.show_branding !== existing?.show_branding;
  // show_branding does not exist on public.profiles; persist it via user_profiles.social_links._show_branding.
  const userProfileOk = await this.saveUserProfile({
    ...mergedSaved,
    show_branding: sanitized.show_branding,
  });
  if (userProfileOk && typeof sanitized.show_branding === 'boolean') {
    mergedSaved.show_branding = sanitized.show_branding;
  } else if (brandingChanged) {
    throw new Error('Could not update branding preference. Please try again.');
  } else if (typeof existing?.show_branding === 'boolean') {
    mergedSaved.show_branding = existing.show_branding;
  }
  this.saveProfileLocal(mergedSaved);
  return mergedSaved;
  }
  } catch (err) {
  if (
    err instanceof Error &&
    /already taken|at least 4 characters|reserved|requires the Starter|requires the Pro|between 4 and|can only contain|branding preference/i.test(err.message)
  ) {
    throw err;
  }
    throw err instanceof Error ? err : new Error('Could not save profile. Please try again.');
  }
  }

  if (isSupabaseConfigured) {
    throw new Error('Could not save profile. Please try again.');
  }

  this.saveProfileLocal(sanitized);
  return sanitized;
  },

  // Sync user-facing fields (and _show_branding) into public.user_profiles.
  async saveUserProfile(profile: Profile): Promise<boolean> {
    if (!isSupabaseConfigured || !supabase) return false;
    try {
      const row = toUserProfilesRow(profile);
      // Preserve any _signup_* fallback keys and _show_branding already stored in social_links.
      const { data: currentRow } = await supabase
        .from('user_profiles')
        .select('social_links')
        .eq('user_id', profile.user_id)
        .maybeSingle();
      const existingSocial =
        currentRow && currentRow.social_links && typeof currentRow.social_links === 'object'
          ? (currentRow.social_links as Record<string, string | undefined>)
          : null;
      if (existingSocial) {
        const mergedSocial = { ...(row.social_links ?? {}) };
        for (const key of ['_signup_persona', '_signup_interests', '_signup_referral', '_signup_completed_at', '_show_branding']) {
          if (existingSocial[key] && !mergedSocial[key]) {
            mergedSocial[key] = existingSocial[key];
          }
        }
        row.social_links = mergedSocial;
      }
      const { error } = await supabase
        .from('user_profiles')
        .upsert(row, { onConflict: 'user_id' });
      if (error) {
        console.warn('[v0] user_profiles upsert failed:', error.message);
        return false;
      }
      return true;
    } catch (err) {
      console.warn('[v0] user_profiles sync error:', err);
      return false;
    }
  },

  /**
   * Persist account details collected at sign-up into Supabase. Best-effort:
   * failures never block the flow (the same data also lives in auth user
   * metadata). Creates the public.user_profiles row only when missing, so a
   * later re-login never overwrites profile edits the user already made.
   */
  async syncSignupDetails(details: {
    userId: string;
    email: string;
    displayName?: string;
    username?: string;
    persona?: string;
    interests?: string[];
    heardFrom?: string;
  }): Promise<void> {
    if (!isSupabaseConfigured || !supabase) return;
    try {
      const normalizedOnboarding = normalizeSignupOnboarding(
        {
          persona: details.persona,
          interests: details.interests,
          heardFrom: details.heardFrom,
        },
        new Date().toISOString(),
      );
      const hasOnboarding = Boolean(
        normalizedOnboarding.signup_persona ||
          normalizedOnboarding.signup_interests.length > 0 ||
          normalizedOnboarding.referral_source,
      );

      const existing = await supabase
        .from('user_profiles')
        .select('user_id, display_name, username, social_links')
        .eq('user_id', details.userId)
        .maybeSingle();
      if (existing.error) {
        console.warn('[v0] user_profiles signup lookup failed:', existing.error.message);
        return;
      }
      if (existing.data) {
        const updatePayload: Record<string, unknown> = {};
        if (!existing.data.display_name && details.displayName) updatePayload.display_name = details.displayName;
        if (!existing.data.username && details.username) updatePayload.username = details.username;
        if (hasOnboarding) {
          if (normalizedOnboarding.signup_persona) updatePayload.signup_persona = normalizedOnboarding.signup_persona;
          if (normalizedOnboarding.signup_interests.length > 0) {
            updatePayload.signup_interests = normalizedOnboarding.signup_interests;
          }
          if (normalizedOnboarding.referral_source) updatePayload.referral_source = normalizedOnboarding.referral_source;
          if (normalizedOnboarding.onboarding_completed_at) {
            updatePayload.onboarding_completed_at = normalizedOnboarding.onboarding_completed_at;
          }
        }
        if (Object.keys(updatePayload).length > 0) {
          const { error } = await supabase
            .from('user_profiles')
            .update(updatePayload)
            .eq('user_id', details.userId);
          if (error && /signup_persona|signup_interests|referral_source|onboarding_completed_at|column/i.test(error.message || '')) {
            const fallbackPayload: Record<string, unknown> = {};
            if (!existing.data.display_name && details.displayName) fallbackPayload.display_name = details.displayName;
            if (!existing.data.username && details.username) fallbackPayload.username = details.username;
            if (hasOnboarding) {
              fallbackPayload.social_links = buildSocialLinksOnboardingFallback(
                (existing.data.social_links as Record<string, string | undefined> | null) ?? null,
                normalizedOnboarding,
              );
            }
            if (Object.keys(fallbackPayload).length > 0) {
              await supabase.from('user_profiles').update(fallbackPayload).eq('user_id', details.userId);
            }
          } else if (error) {
            console.warn('[v0] user_profiles display_name update failed:', error.message);
          }
        }
        return;
      }
      const insertPayload: Record<string, unknown> = {
        user_id: details.userId,
        email: details.email,
        display_name: details.displayName || null,
        username: details.username || null,
      };
      if (hasOnboarding) {
        insertPayload.signup_persona = normalizedOnboarding.signup_persona;
        insertPayload.signup_interests = normalizedOnboarding.signup_interests;
        insertPayload.referral_source = normalizedOnboarding.referral_source;
        insertPayload.onboarding_completed_at = normalizedOnboarding.onboarding_completed_at;
      }
      const { error } = await supabase.from('user_profiles').insert(insertPayload);
      if (error && /signup_persona|signup_interests|referral_source|onboarding_completed_at|column/i.test(error.message || '')) {
        const fallbackInsert: Record<string, unknown> = {
          user_id: details.userId,
          email: details.email,
          display_name: details.displayName || null,
          username: details.username || null,
        };
        if (hasOnboarding) {
          fallbackInsert.social_links = buildSocialLinksOnboardingFallback(null, normalizedOnboarding);
        }
        const retry = await supabase.from('user_profiles').insert(fallbackInsert);
        if (retry.error) console.warn('[v0] user_profiles signup fallback insert failed:', retry.error.message);
      } else if (error) {
        console.warn('[v0] user_profiles signup insert failed:', error.message);
      }
    } catch (err) {
      console.warn('[v0] user_profiles signup sync error:', err);
    }
  },

  /**
   * Persist the onboarding preferences (step 2 of sign-up) onto both
   * auth.users metadata AND public.user_profiles so Admin Panel -> Users -> View
   * can read them immediately. Best-effort: failures never block the flow.
   */
  async saveSignupPreferences(prefs: {
    userId?: string;
    email?: string;
    displayName?: string;
    username?: string;
    persona?: string;
    interests?: string[];
    heardFrom?: string;
  }): Promise<void> {
    if (!isSupabaseConfigured || !supabase) return;
    const nowIso = new Date().toISOString();
    const normalized = normalizeSignupOnboarding(
      {
        persona: prefs.persona,
        interests: prefs.interests,
        heardFrom: prefs.heardFrom,
      },
      nowIso,
    );
    const metaData: Record<string, unknown> = {};
    if (normalized.signup_persona) metaData.persona = normalized.signup_persona;
    if (normalized.signup_interests.length > 0) metaData.interests = normalized.signup_interests;
    if (normalized.referral_source) metaData.heard_from = normalized.referral_source;
    if (!Object.keys(metaData).length) return;

    let targetUserId = prefs.userId || null;
    let targetEmail = prefs.email || null;
    let targetDisplayName = prefs.displayName || null;
    let targetUsername = prefs.username || null;

    try {
      const { data: updatedAuth, error } = await supabase.auth.updateUser({ data: metaData });
      if (error) {
        console.warn('[v0] signup preferences auth metadata save failed:', error.message);
      } else if (updatedAuth?.user) {
        targetUserId = targetUserId || updatedAuth.user.id;
        targetEmail = targetEmail || updatedAuth.user.email || null;
        const meta = (updatedAuth.user.user_metadata ?? {}) as Record<string, unknown>;
        targetDisplayName = targetDisplayName || (typeof meta.full_name === 'string' ? meta.full_name : null);
        targetUsername = targetUsername || (typeof meta.username === 'string' ? meta.username : null);
      }
    } catch (err) {
      console.warn('[v0] signup preferences auth metadata error:', err);
    }

    try {
      if (!targetUserId) {
        const { data: sessionData } = await supabase.auth.getUser();
        targetUserId = sessionData.user?.id || null;
        targetEmail = targetEmail || sessionData.user?.email || null;
      }
      if (!targetUserId) return;

      const { data: existingRow } = await supabase
        .from('user_profiles')
        .select('user_id, social_links')
        .eq('user_id', targetUserId)
        .maybeSingle();

      const onboardingColumns = {
        signup_persona: normalized.signup_persona,
        signup_interests: normalized.signup_interests,
        referral_source: normalized.referral_source,
        onboarding_completed_at: normalized.onboarding_completed_at,
        updated_at: nowIso,
      };

      let saveErr: { message?: string } | null = null;
      if (existingRow) {
        const res = await supabase
          .from('user_profiles')
          .update(onboardingColumns)
          .eq('user_id', targetUserId);
        saveErr = res.error;
      } else {
        const res = await supabase.from('user_profiles').insert({
          user_id: targetUserId,
          email: targetEmail,
          display_name: targetDisplayName,
          username: targetUsername,
          role: 'user',
          ...onboardingColumns,
        });
        saveErr = res.error;
      }

      if (
        saveErr &&
        /signup_persona|signup_interests|referral_source|onboarding_completed_at|column/i.test(saveErr.message || '')
      ) {
        const mergedSocial = buildSocialLinksOnboardingFallback(
          (existingRow?.social_links as Record<string, string | undefined> | null) ?? null,
          normalized,
        );
        if (existingRow) {
          await supabase
            .from('user_profiles')
            .update({ social_links: mergedSocial, updated_at: nowIso })
            .eq('user_id', targetUserId);
        } else {
          await supabase.from('user_profiles').insert({
            user_id: targetUserId,
            email: targetEmail,
            display_name: targetDisplayName,
            username: targetUsername,
            role: 'user',
            social_links: mergedSocial,
            updated_at: nowIso,
          });
        }
      } else if (saveErr) {
        console.warn('[v0] user_profiles onboarding save failed:', saveErr.message);
      }
    } catch (err) {
      console.warn('[v0] user_profiles onboarding save error:', err);
    }
  },

  // Best-effort read from public.user_profiles, merged over the base profile.
  async getUserUserProfile(userId: string): Promise<UserProfileRow | null> {
    if (!isSupabaseConfigured || !supabase) return null;
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();
      if (!error && data) return data as UserProfileRow;
    } catch (err) {
      console.warn('[v0] user_profiles read error:', err);
    }
    return null;
  },

  saveProfileLocal(profile: Profile) {
    const profilesStr = volatileStorage.getItem(STORAGE_KEYS.PROFILES);
    let profiles: Profile[] = profilesStr ? JSON.parse(profilesStr) : [DEMO_PROFILE];
    const index = profiles.findIndex((p) => p.id === profile.id || p.username === profile.username);
    if (index >= 0) {
      profiles[index] = profile;
    } else {
      profiles.push(profile);
    }
    volatileStorage.setItem(STORAGE_KEYS.PROFILES, JSON.stringify(profiles));

    // Update active user username if matched
    const active = this.getActiveUser();
    if (active && active.id === profile.user_id) {
      this.setActiveUser({
        ...active,
        business_name: profile.business_name,
        username: profile.username,
      });
    }
  },

  // --- PRODUCTS ---
  async getProducts(profileId: string): Promise<Product[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('profile_id', profileId)
        .order('sort_order', { ascending: true });
      if (error) {
        if (error instanceof Error) throw error;
        throw new Error((error as { message?: string }).message || 'Failed to load products');
      }
      return (data || []) as Product[];
    }

    const productsStr = volatileStorage.getItem(STORAGE_KEYS.PRODUCTS);
    const products: Product[] = productsStr ? JSON.parse(productsStr) : DEMO_PRODUCTS;
    return products
      .filter((p) => p.profile_id === profileId)
      .sort((a, b) => a.sort_order - b.sort_order);
  },

  async saveProduct(product: Product): Promise<Product> {
    const currentProfile = await this.getCurrentUserProfile().catch(() => null);
    const entitlements = await getLivePlanEntitlements(
      currentProfile?.plan || this.getActiveUser()?.plan || 'free',
    );
    const existingProducts = await this.getProducts(product.profile_id);
    const isEditing = existingProducts.some((p) => p.id === product.id);

    if (
      !isEditing &&
      entitlements.productLimit !== null &&
      existingProducts.length >= entitlements.productLimit
    ) {
      throw new PlanLimitError(
        `Your ${entitlements.planName} plan allows up to ${entitlements.productLimit} products. Upgrade to Starter for unlimited products.`,
        'PRODUCT_LIMIT',
        'starter',
      );
    }

    const sanitized = sanitizeProductForPlan(
      { ...product, updated_at: new Date().toISOString() },
      entitlements,
    );

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('products')
          .upsert(sanitized)
          .select()
          .single();
        if (error) {
          if (error.code === '23505') {
            throw new Error(error.message || 'A product with this identifier already exists.');
          }
          if (error.code === 'P0001' && error.message) {
            throw new Error(error.message);
          }
          throw new Error(error.message || 'Could not save product. Please try again.');
        }
        if (data) {
          this.saveProductLocal(data as Product);
          return data as Product;
        }
      } catch (err) {
        console.warn('Supabase saveProduct error:', err);
        throw err instanceof Error ? err : new Error('Could not save product. Please try again.');
      }
      throw new Error('Could not save product. Please try again.');
    }

    this.saveProductLocal(sanitized);
    return sanitized;
  },

  saveProductLocal(product: Product) {
    const productsStr = volatileStorage.getItem(STORAGE_KEYS.PRODUCTS);
    let products: Product[] = productsStr ? JSON.parse(productsStr) : DEMO_PRODUCTS;
    const index = products.findIndex((p) => p.id === product.id);
    if (index >= 0) {
      products[index] = product;
    } else {
      products.push(product);
    }
    volatileStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
  },

  async deleteProduct(productId: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase.from('products').delete().eq('id', productId);
        if (error) throw error;
      } catch (err) {
        throw err instanceof Error ? err : new Error('Could not delete product. Please try again.');
      }
    }

    const productsStr = volatileStorage.getItem(STORAGE_KEYS.PRODUCTS);
    let products: Product[] = productsStr ? JSON.parse(productsStr) : DEMO_PRODUCTS;
    products = products.filter((p) => p.id !== productId);
    volatileStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
  },

  // --- LINKS ---
  async getLinks(profileId: string): Promise<LinkItem[]> {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('links')
          .select('*')
          .eq('profile_id', profileId)
          .order('sort_order', { ascending: true });
        if (!error && data) return data as LinkItem[];
      } catch { /* handled by the fail-closed return below */ }
      return [];
    }

    const linksStr = volatileStorage.getItem(STORAGE_KEYS.LINKS);
    const links: LinkItem[] = linksStr ? JSON.parse(linksStr) : DEMO_LINKS;
    return links
      .filter((l) => l.profile_id === profileId)
      .sort((a, b) => a.sort_order - b.sort_order);
  },

  async saveLink(link: LinkItem): Promise<LinkItem> {
    if (isSupabaseConfigured && supabase) {
      try {
        const safeLink = {
          id: link.id,
          profile_id: link.profile_id,
          title: link.title,
          url: link.url,
          icon: link.icon,
          sort_order: link.sort_order,
          is_active: link.is_active,
          created_at: link.created_at,
        };
        const { data, error } = await supabase
          .from('links')
          .upsert(safeLink)
          .select()
          .single();
        if (error) {
          if (error.code === '23505') {
            throw new Error(error.message || 'This link already exists.');
          }
          if (error.code === 'P0001' && error.message) {
            throw new Error(error.message);
          }
          throw new Error(error.message || 'Could not save link. Please try again.');
        }
        if (data) {
          this.saveLinkLocal(data as LinkItem);
          return data as LinkItem;
        }
      } catch (err) {
        throw err instanceof Error ? err : new Error('Could not save link. Please try again.');
      }
      throw new Error('Could not save link. Please try again.');
    }

    this.saveLinkLocal(link);
    return link;
  },

  saveLinkLocal(link: LinkItem) {
    const linksStr = volatileStorage.getItem(STORAGE_KEYS.LINKS);
    let links: LinkItem[] = linksStr ? JSON.parse(linksStr) : DEMO_LINKS;
    const index = links.findIndex((l) => l.id === link.id);
    if (index >= 0) {
      links[index] = link;
    } else {
      links.push(link);
    }
    volatileStorage.setItem(STORAGE_KEYS.LINKS, JSON.stringify(links));
  },

  async deleteLink(linkId: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('links').delete().eq('id', linkId);
      if (error) throw error;
    }

    const linksStr = volatileStorage.getItem(STORAGE_KEYS.LINKS);
    let links: LinkItem[] = linksStr ? JSON.parse(linksStr) : DEMO_LINKS;
    links = links.filter((l) => l.id !== linkId);
    volatileStorage.setItem(STORAGE_KEYS.LINKS, JSON.stringify(links));
  },

  // --- ANALYTICS TRACKING ---
  async recordAnalyticsEvent(profileId: string, event_type: EventType, metadata: Record<string, any> = {}): Promise<void> {
    const event: AnalyticsEvent = {
      id: `ev_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      profile_id: profileId,
      event_type,
      metadata,
      created_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('analytics_events').insert(event);
      if (error) throw error;
      return;
    }

    try {
      const eventsStr = volatileStorage.getItem(STORAGE_KEYS.EVENTS);
      const events: AnalyticsEvent[] = eventsStr ? JSON.parse(eventsStr) : DEMO_ANALYTICS_EVENTS;
      events.push(event);
      // Keep recent 1000 events in local storage to prevent size explosion
      if (events.length > 1000) {
        events.splice(0, events.length - 1000);
      }
      volatileStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(events));
    } catch {
      // ignore
    }
  },

  async getAnalytics(profileId: string): Promise<{
    events: AnalyticsEvent[];
    totalViews: number;
    whatsappClicks: number;
    callClicks: number;
    directionsClicks: number;
    productClicks: number;
    linkClicks: number;
    qrVisits: number;
  }> {
    let events: AnalyticsEvent[] = [];

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('analytics_events')
          .select('*')
          .eq('profile_id', profileId)
          .order('created_at', { ascending: false });
        if (!error && data) events = data as AnalyticsEvent[];
      } catch {}
      if (events.length === 0) {
        return { events: [], totalViews: 0, whatsappClicks: 0, callClicks: 0, directionsClicks: 0, productClicks: 0, linkClicks: 0, qrVisits: 0 };
      }
    }

    if (events.length === 0) {
      const eventsStr = volatileStorage.getItem(STORAGE_KEYS.EVENTS);
      const allEvents: AnalyticsEvent[] = eventsStr ? JSON.parse(eventsStr) : DEMO_ANALYTICS_EVENTS;
      events = allEvents.filter((e) => e.profile_id === profileId);
    }

    let totalViews = 0;
    let whatsappClicks = 0;
    let callClicks = 0;
    let directionsClicks = 0;
    let productClicks = 0;
    let linkClicks = 0;
    let qrVisits = 0;

    events.forEach((ev) => {
      switch (ev.event_type) {
        case 'page_view':
          totalViews++;
          break;
        case 'whatsapp_click':
          whatsappClicks++;
          break;
        case 'call_click':
          callClicks++;
          break;
        case 'directions_click':
          directionsClicks++;
          break;
        case 'product_click':
          productClicks++;
          break;
        case 'link_click':
          linkClicks++;
          break;
        case 'qr_visit':
          qrVisits++;
          break;
      }
    });

    // If demo profile 'profile_anant_1', add baseline metrics so dashboard shows the realistic figures
    if (profileId === 'profile_anant_1') {
      totalViews = Math.max(totalViews, 12482);
      whatsappClicks = Math.max(whatsappClicks, 382);
      productClicks = Math.max(productClicks, 194);
      callClicks = Math.max(callClicks, 91);
      directionsClicks = Math.max(directionsClicks, 64);
      qrVisits = Math.max(qrVisits, 47);
    }

    return {
      events,
      totalViews,
      whatsappClicks,
      callClicks,
      directionsClicks,
      productClicks,
      linkClicks,
      qrVisits,
    };
  },

  async getAnalyticsSummary(profileId: string): Promise<AnalyticsSummary> {
    const data = await this.getAnalytics(profileId);
    return {
      total_views: data.totalViews,
      unique_visitors: Math.round(data.totalViews * 0.78),
      whatsapp_clicks: data.whatsappClicks,
      call_clicks: data.callClicks,
      direction_clicks: data.directionsClicks,
      product_clicks: data.productClicks,
      link_clicks: data.linkClicks,
      qr_visits: data.qrVisits,
    };
  },

  async getAnalyticsSummaryForTargets(targetIds: string[]): Promise<AnalyticsSummary> {
    const ids = Array.from(new Set(targetIds.map((id) => id?.trim()).filter(Boolean))) as string[];
    if (ids.length === 0) {
      return {
        total_views: 0,
        unique_visitors: 0,
        whatsapp_clicks: 0,
        call_clicks: 0,
        direction_clicks: 0,
        product_clicks: 0,
        link_clicks: 0,
        qr_visits: 0,
      };
    }
    const summaries = await Promise.all(ids.map((id) => this.getAnalyticsSummary(id)));
    return summaries.reduce<AnalyticsSummary>(
      (acc, cur) => ({
        total_views: acc.total_views + cur.total_views,
        unique_visitors: acc.unique_visitors + cur.unique_visitors,
        whatsapp_clicks: acc.whatsapp_clicks + cur.whatsapp_clicks,
        call_clicks: acc.call_clicks + cur.call_clicks,
        direction_clicks: acc.direction_clicks + cur.direction_clicks,
        product_clicks: acc.product_clicks + cur.product_clicks,
        link_clicks: acc.link_clicks + cur.link_clicks,
        qr_visits: acc.qr_visits + cur.qr_visits,
      }),
      {
        total_views: 0,
        unique_visitors: 0,
        whatsapp_clicks: 0,
        call_clicks: 0,
        direction_clicks: 0,
        product_clicks: 0,
        link_clicks: 0,
        qr_visits: 0,
      },
    );
  },

  async getRecentEvents(profileId: string, limit: number = 10): Promise<AnalyticsEvent[]> {
    const data = await this.getAnalytics(profileId);
    return (data.events || []).slice(0, limit);
  },

  // --- CUSTOMERS & ORDERS ---
  async getCustomers(profileId: string): Promise<Customer[]> {
    return this.getCustomersForTargets([profileId]);
  },

  async getCustomersForTargets(targetIds: string[]): Promise<Customer[]> {
    const ids = Array.from(new Set(targetIds.map((id) => id?.trim()).filter(Boolean))) as string[];
    if (ids.length === 0) return [];

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('customers')
          .select('*')
          .in('profile_id', ids)
          .order('created_at', { ascending: false });
        if (!error && data) return data as Customer[];
      } catch {}
      return [];
    }

    const str = volatileStorage.getItem(STORAGE_KEYS.CUSTOMERS);
    const customers: Customer[] = str ? JSON.parse(str) : DEMO_CUSTOMERS;
    const idSet = new Set(ids);
    return customers.filter((c) => idSet.has(c.profile_id));
  },

  async saveCustomer(customer: Customer): Promise<Customer> {
    if (isSupabaseConfigured && supabase) {
      try {
        const safeCustomer = {
          id: customer.id,
          profile_id: customer.profile_id,
          name: customer.name,
          phone: customer.phone,
          email: customer.email,
          ...(customer.notes !== undefined ? { notes: customer.notes } : {}),
          ...(customer.created_at ? { created_at: customer.created_at } : {}),
        };
        const { data, error } = await supabase
          .from('customers')
          .upsert(safeCustomer)
          .select()
          .single();
        if (error) {
          if (error.code === '23505') {
            throw new Error(error.message || 'This customer already exists.');
          }
          if (error.code === 'P0001' && error.message) {
            throw new Error(error.message);
          }
          throw new Error(error.message || 'Could not save customer. Please try again.');
        }
        if (data) {
          this.saveCustomerLocal(data as Customer);
          return data as Customer;
        }
      } catch (err) {
        throw err instanceof Error ? err : new Error('Could not save customer. Please try again.');
      }
      throw new Error('Could not save customer. Please try again.');
    }

    this.saveCustomerLocal(customer);
    return customer;
  },

  saveCustomerLocal(customer: Customer) {
    const str = volatileStorage.getItem(STORAGE_KEYS.CUSTOMERS);
    let customers: Customer[] = str ? JSON.parse(str) : DEMO_CUSTOMERS;
    const idx = customers.findIndex((c) => c.id === customer.id);
    if (idx >= 0) {
      customers[idx] = customer;
    } else {
      customers.unshift(customer);
    }
    volatileStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
  },

  async getOrders(profileId: string): Promise<Order[]> {
    return this.getOrdersForTargets([profileId]);
  },

  async getOrdersForTargets(targetIds: string[]): Promise<Order[]> {
    const ids = Array.from(new Set(targetIds.map((id) => id?.trim()).filter(Boolean))) as string[];
    if (ids.length === 0) return [];

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .in('profile_id', ids)
        .order('created_at', { ascending: false });
      if (error) {
        if (error instanceof Error) throw error;
        throw new Error((error as { message?: string }).message || 'Failed to load orders');
      }
      return dedupeSortOrdersDesc((data || []) as Order[]);
    }

    const str = volatileStorage.getItem(STORAGE_KEYS.ORDERS);
    const orders: Order[] = str ? JSON.parse(str) : DEMO_ORDERS;
    const idSet = new Set(ids);
    return dedupeSortOrdersDesc(orders.filter((o) => idSet.has(o.profile_id)));
  },

  async updateOrderStatus(orderId: string, status: Order['status']): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('orders').update({ status }).eq('id', orderId);
      if (error) throw error;
      return;
    }

    const str = volatileStorage.getItem(STORAGE_KEYS.ORDERS);
    let orders: Order[] = str ? JSON.parse(str) : DEMO_ORDERS;
    orders = orders.map((o) => (o.id === orderId ? { ...o, status } : o));
    volatileStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
  },

  async createOrder(order: Order): Promise<Order> {
    if (isSupabaseConfigured && supabase) {
      const { fullPayload, fallbackPayload } = buildOrderInsertCandidates(order);
      const { error } = await supabase.from('orders').insert(fullPayload);
      if (error) {
        const isSchemaColumnError =
          /column .* does not exist|schema cache|Could not find/i.test(error.message || '');
        if (isSchemaColumnError) {
          const retry = await supabase.from('orders').insert(fallbackPayload);
          if (retry.error) throw retry.error;
        } else {
          throw error;
        }
      }
      this.saveOrderLocal(order);
      return order;
    }

    this.saveOrderLocal(order);
    return order;
  },

  saveOrderLocal(order: Order) {
    const str = volatileStorage.getItem(STORAGE_KEYS.ORDERS);
    const orders: Order[] = str ? JSON.parse(str) : DEMO_ORDERS;
    orders.unshift(order);
    volatileStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
  },

  resetToDemo() {
    volatileStorage.setItem(STORAGE_KEYS.PROFILES, JSON.stringify([DEMO_PROFILE]));
    volatileStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(DEMO_PRODUCTS));
    volatileStorage.setItem(STORAGE_KEYS.LINKS, JSON.stringify(DEMO_LINKS));
    volatileStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(DEMO_ANALYTICS_EVENTS));
    volatileStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(DEMO_CUSTOMERS));
    volatileStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(DEMO_ORDERS));
    this.loginDemoUser();
  },

  // --- LIVE QUEUE / TOKENS ---
  getQueueEntries(profileId: string): QueueEntry[] {
    const str = volatileStorage.getItem(STORAGE_KEYS.QUEUE);
    const all: QueueEntry[] = str ? JSON.parse(str) : [];
    const today = new Date().toDateString();
    return all
      .filter((e) => e.profile_id === profileId && new Date(e.created_at).toDateString() === today)
      .sort((a, b) => a.token - b.token);
  },

  saveQueueEntriesLocal(profileId: string, entries: QueueEntry[]) {
    try {
      const str = volatileStorage.getItem(STORAGE_KEYS.QUEUE);
      const all: QueueEntry[] = str ? JSON.parse(str) : [];
      const today = new Date().toDateString();
      const others = all.filter(
        (e) => !(e.profile_id === profileId && new Date(e.created_at).toDateString() === today),
      );
      volatileStorage.setItem(STORAGE_KEYS.QUEUE, JSON.stringify([...others, ...entries]));
    } catch {
      // ignore local quota errors
    }
  },

  async fetchQueueEntries(profileId: string): Promise<QueueEntry[]> {
    const localEntries = this.getQueueEntries(profileId);
    if (!isSupabaseConfigured || !supabase || !profileId || profileId.startsWith('preview_')) {
      return localEntries;
    }

    try {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);

      const { data: sessionData } = await supabase.auth.getSession();
      const isSignedIn = Boolean(sessionData.session?.user);

      let data: QueueEntry[] | null = null;
      let error: { message?: string } | null = null;

      if (isSignedIn) {
        const ownerRes = await supabase
          .from('queue_entries')
          .select('*')
          .eq('profile_id', profileId)
          .gte('created_at', startOfDay.toISOString())
          .order('token', { ascending: true });
        if (!ownerRes.error && Array.isArray(ownerRes.data)) {
          data = ownerRes.data as QueueEntry[];
          if (data.length === 0) {
            this.saveQueueEntriesLocal(profileId, []);
            return [];
          }
        }
      }

      // Public visitors (and signed-in visitors browsing another salon) read the
      // privacy-safe public_queue_entries view which strips customer_phone.
      if (!data) {
        const publicRes = await supabase
          .from('public_queue_entries')
          .select('*')
          .eq('profile_id', profileId)
          .gte('created_at', startOfDay.toISOString())
          .order('token', { ascending: true });

        if (!publicRes.error && Array.isArray(publicRes.data)) {
          data = (publicRes.data as Array<Partial<QueueEntry>>).map((row) => ({
            ...(row as QueueEntry),
            customer_phone: row.customer_phone ?? '',
          }));
        } else {
          // Graceful fallback if public_queue_entries migration has not been applied yet
          const legacyRes = await supabase
            .from('queue_entries')
            .select('*')
            .eq('profile_id', profileId)
            .gte('created_at', startOfDay.toISOString())
            .order('token', { ascending: true });
          data = (legacyRes.data as QueueEntry[] | null) ?? null;
          error = legacyRes.error;
        }
      }

      if (error || !Array.isArray(data)) {
        return [];
      }

      if (data.length === 0) {
        this.saveQueueEntriesLocal(profileId, []);
        return [];
      }

      // Build photo/price lookup from local entries & today's orders (fallback when DB migration hasn't added customer_photo column yet)
      const localById = new Map<string, QueueEntry>(localEntries.map((e) => [e.id, e]));
      const orderMetaByToken = new Map<number, { photo?: string; price?: number }>();
      try {
        const { data: orderRows } = await supabase
          .from('orders')
          .select('items, total_amount, created_at')
          .eq('profile_id', profileId)
          .gte('created_at', startOfDay.toISOString());
        if (Array.isArray(orderRows)) {
          for (const row of orderRows) {
            const firstItem = Array.isArray(row.items) ? row.items[0] : null;
            const tok = firstItem?.token;
            if (typeof tok === 'number') {
              orderMetaByToken.set(tok, {
                photo: firstItem?.photo || undefined,
                price: typeof row.total_amount === 'number' ? row.total_amount : firstItem?.price,
              });
            }
          }
        }
      } catch {
        // Anonymous visitors may not have SELECT access on orders; skip quietly
      }

      const mergedMap = new Map<string, QueueEntry>();
      for (const row of data as QueueEntry[]) {
        const localMatch = localById.get(row.id);
        const orderMeta = orderMetaByToken.get(row.token);
        mergedMap.set(row.id, {
          ...row,
          customer_photo: row.customer_photo || localMatch?.customer_photo || orderMeta?.photo,
          service_price: row.service_price ?? localMatch?.service_price ?? orderMeta?.price,
        });
      }

      const merged = Array.from(mergedMap.values()).sort((a, b) => a.token - b.token);
      this.saveQueueEntriesLocal(profileId, merged);
      return merged;
    } catch {
      return [];
    }
  },

  async fetchQueueEntriesForTargets(targetIds: string[]): Promise<QueueEntry[]> {
    const ids = Array.from(new Set(targetIds.map((id) => id?.trim()).filter(Boolean))) as string[];
    if (ids.length === 0) return [];
    const lists = await Promise.all(ids.map((id) => this.fetchQueueEntries(id).catch(() => [])));
    const byId = new Map<string, QueueEntry>();
    for (const list of lists) {
      for (const entry of list) {
        if (!byId.has(entry.id)) byId.set(entry.id, entry);
      }
    }
    return Array.from(byId.values()).sort(
      (a, b) => Date.parse(b.created_at || '') - Date.parse(a.created_at || '') || a.token - b.token,
    );
  },

  joinQueue(
    profileId: string,
    data: {
      customer_name: string;
      customer_phone: string;
      customer_photo?: string;
      service_name: string;
      service_minutes: number;
      service_price?: number;
    },
  ): QueueEntry {
    const str = volatileStorage.getItem(STORAGE_KEYS.QUEUE);
    const all: QueueEntry[] = str ? JSON.parse(str) : [];
    const today = new Date().toDateString();
    const todaysForProfile = all.filter(
      (e) => e.profile_id === profileId && new Date(e.created_at).toDateString() === today,
    );
    const now = new Date().toISOString();
    const entry: QueueEntry = {
      id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      profile_id: profileId,
      token: todaysForProfile.reduce((max, e) => Math.max(max, e.token), 0) + 1,
      customer_name: data.customer_name.trim(),
      customer_phone: data.customer_phone.trim(),
      customer_photo: data.customer_photo || undefined,
      service_name: data.service_name,
      service_minutes: data.service_minutes,
      service_price: data.service_price,
      status: 'waiting',
      created_at: now,
      updated_at: now,
    };
    all.push(entry);
    volatileStorage.setItem(STORAGE_KEYS.QUEUE, JSON.stringify(all));
    volatileStorage.setItem(`linkos_my_ticket_${profileId}`, entry.id);
    return entry;
  },

  async joinQueueAsync(
    profileId: string,
    data: {
      customer_name: string;
      customer_phone: string;
      customer_photo?: string;
      service_name: string;
      service_minutes: number;
      service_price?: number;
      business_name?: string;
    },
  ): Promise<QueueEntry> {
    const existing = await this.fetchQueueEntries(profileId);
    const nextToken = existing.reduce((max, e) => Math.max(max, e.token), 0) + 1;
    const now = new Date().toISOString();
    const entry: QueueEntry = {
      id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      profile_id: profileId,
      token: nextToken,
      customer_name: data.customer_name.trim(),
      customer_phone: data.customer_phone.trim(),
      customer_photo: data.customer_photo || undefined,
      service_name: data.service_name,
      service_minutes: data.service_minutes,
      service_price: data.service_price,
      status: 'waiting',
      created_at: now,
      updated_at: now,
    };

    const persistLocalEntry = (savedEntry: QueueEntry) => {
      const str = volatileStorage.getItem(STORAGE_KEYS.QUEUE);
      const all: QueueEntry[] = str ? JSON.parse(str) : [];
      all.push(savedEntry);
      volatileStorage.setItem(STORAGE_KEYS.QUEUE, JSON.stringify(all));
      volatileStorage.setItem(`linkos_my_ticket_${profileId}`, savedEntry.id);
    };

    const buildMirrorOrder = (savedEntry: QueueEntry): Order => ({
      id: `ord_q_${savedEntry.id}`,
      profile_id: profileId,
      customer_name: savedEntry.customer_name,
      customer_phone: savedEntry.customer_phone,
      customer_photo: savedEntry.customer_photo,
      token: savedEntry.token,
      product_name: `Token #${savedEntry.token} · ${savedEntry.service_name}`,
      quantity: 1,
      items: [
        {
          productId: savedEntry.id,
          name: savedEntry.service_name,
          price: savedEntry.service_price ?? 0,
          quantity: 1,
          photo: savedEntry.customer_photo,
          token: savedEntry.token,
          minutes: savedEntry.service_minutes,
        },
      ],
      total_amount: savedEntry.service_price ?? 0,
      status: 'pending',
      created_at: savedEntry.created_at,
    });

    if (isSupabaseConfigured && supabase && !profileId.startsWith('preview_')) {
      // 1. Persist live queue entry in Supabase first, requesting server-assigned token.
      // When RLS blocks anon SELECT on the returning row, fall back to a plain insert.
      const isSelectRlsError = (err: { code?: string; message?: string } | null) =>
        Boolean(
          err &&
            (err.code === '42501' ||
              err.code === 'PGRST116' ||
              /row-level security|permission denied|0 rows/i.test(err.message || '')),
        );
      const isColumnError = (err: { message?: string } | null) =>
        Boolean(
          err && /column .* does not exist|schema cache|Could not find/i.test(err.message || ''),
        );

      const insertQueueRow = async (payload: Record<string, unknown>) => {
        const res = await supabase!
          .from('queue_entries')
          .insert(payload)
          .select('token, status, created_at')
          .single();
        if (!res.error && res.data) {
          return { data: res.data as { token?: number; status?: QueueEntryStatus; created_at?: string }, error: null };
        }
        if (isSelectRlsError(res.error)) {
          const plainRes = await supabase!.from('queue_entries').insert(payload);
          return { data: null, error: plainRes.error };
        }
        return { data: null, error: res.error };
      };

      const fullPayload = {
        id: entry.id,
        profile_id: entry.profile_id,
        token: entry.token,
        customer_name: entry.customer_name,
        customer_phone: entry.customer_phone,
        customer_photo: entry.customer_photo ?? null,
        service_name: entry.service_name,
        service_minutes: entry.service_minutes,
        service_price: entry.service_price ?? null,
        status: 'waiting',
        created_at: entry.created_at,
        updated_at: entry.updated_at,
      };

      let insertResult = await insertQueueRow(fullPayload);
      if (insertResult.error && isColumnError(insertResult.error)) {
        const { customer_photo: _p, service_price: _sp, ...basePayload } = fullPayload;
        insertResult = await insertQueueRow(basePayload);
      }
      if (insertResult.error) {
        throw new Error(insertResult.error.message || 'Could not create queue entry.');
      }
      if (insertResult.data) {
        if (typeof insertResult.data.token === 'number') entry.token = insertResult.data.token;
        if (insertResult.data.status) entry.status = insertResult.data.status;
        if (insertResult.data.created_at) entry.created_at = insertResult.data.created_at;
      }

      // Queue entry write succeeded on the server — save it locally now.
      persistLocalEntry(entry);

      // 2. Persist booking order in Supabase (items jsonb always stores photo & token even before migration).
      const order = buildMirrorOrder(entry);
      const fullOrderPayload = {
        id: order.id,
        profile_id: order.profile_id,
        customer_name: order.customer_name,
        customer_phone: order.customer_phone,
        customer_photo: order.customer_photo ?? null,
        token: order.token ?? null,
        product_name: order.product_name,
        quantity: order.quantity,
        items: order.items,
        total_amount: order.total_amount,
        status: 'pending',
        created_at: order.created_at,
      };
      const orderRes = await supabase.from('orders').insert(fullOrderPayload);
      if (orderRes.error) {
        if (isColumnError(orderRes.error)) {
          const { customer_photo: _op, token: _ot, ...baseOrderPayload } = fullOrderPayload;
          const retry = await supabase.from('orders').insert(baseOrderPayload);
          if (retry.error) {
            console.error('[LinkOS] Queue order mirror insert failed:', retry.error.message);
            throw new Error(
              `Queue token #${entry.token} was created, but the booking order could not be saved: ${retry.error.message || 'Please notify the staff.'}`,
            );
          }
        } else {
          console.error('[LinkOS] Queue order mirror insert failed:', orderRes.error.message);
          throw new Error(
            `Queue token #${entry.token} was created, but the booking order could not be saved: ${orderRes.error.message || 'Please notify the staff.'}`,
          );
        }
      }
      this.saveOrderLocal(order);
      return entry;
    }

    persistLocalEntry(entry);
    this.saveOrderLocal(buildMirrorOrder(entry));
    return entry;
  },

  updateQueueEntry(profileId: string, entryId: string, status: QueueEntryStatus): QueueEntry | undefined {
    const str = volatileStorage.getItem(STORAGE_KEYS.QUEUE);
    const all: QueueEntry[] = str ? JSON.parse(str) : [];
    const entry = all.find((e) => e.id === entryId);
    if (entry) {
      entry.status = status;
      entry.updated_at = new Date().toISOString();
      volatileStorage.setItem(STORAGE_KEYS.QUEUE, JSON.stringify(all));
      if (status === 'done') volatileStorage.removeItem(`linkos_my_ticket_${profileId}`);
    }
    return entry;
  },

  async updateQueueEntryAsync(
    profileId: string,
    entryId: string,
    status: QueueEntryStatus,
  ): Promise<QueueEntry | undefined> {
    const prevAllStr = volatileStorage.getItem(STORAGE_KEYS.QUEUE);
    const prevTicketId = volatileStorage.getItem(`linkos_my_ticket_${profileId}`);
    const updated = this.updateQueueEntry(profileId, entryId, status);
    const now = new Date().toISOString();
    const mappedOrderStatus: Order['status'] =
      status === 'serving' ? 'confirmed' : status === 'done' ? 'completed' : status === 'skipped' ? 'cancelled' : 'pending';

    const rollback = () => {
      if (prevAllStr !== null) {
        volatileStorage.setItem(STORAGE_KEYS.QUEUE, prevAllStr);
      } else {
        volatileStorage.removeItem(STORAGE_KEYS.QUEUE);
      }
      if (prevTicketId !== null) {
        volatileStorage.setItem(`linkos_my_ticket_${profileId}`, prevTicketId);
      }
    };

    if (isSupabaseConfigured && supabase && !profileId.startsWith('preview_')) {
      try {
        const { error } = await supabase
          .from('queue_entries')
          .update({ status, updated_at: now })
          .eq('id', entryId)
          .eq('profile_id', profileId);
        if (error) {
          throw new Error(error.message || 'Could not update queue entry.');
        }
      } catch (err) {
        rollback();
        throw err instanceof Error ? err : new Error('Could not update queue entry.');
      }
      await this.updateOrderStatus(`ord_q_${entryId}`, mappedOrderStatus).catch(() => {});
    } else {
      await this.updateOrderStatus(`ord_q_${entryId}`, mappedOrderStatus).catch(() => {});
    }

    return updated;
  },

  serveNextInQueue(profileId: string): QueueEntry | undefined {
    const entries = this.getQueueEntries(profileId);
    const serving = entries.find((e) => e.status === 'serving');
    if (serving) this.updateQueueEntry(profileId, serving.id, 'done');
    const next = entries.find((e) => e.status === 'waiting');
    if (!next) return undefined;
    return this.updateQueueEntry(profileId, next.id, 'serving');
  },

  async serveNextInQueueAsync(profileId: string): Promise<QueueEntry | undefined> {
    const entries = await this.fetchQueueEntries(profileId);
    const serving = entries.find((e) => e.status === 'serving');
    if (serving) await this.updateQueueEntryAsync(profileId, serving.id, 'done');
    const next = entries.find((e) => e.status === 'waiting');
    if (!next) return undefined;
    return this.updateQueueEntryAsync(profileId, next.id, 'serving');
  },

  getMyTicketId(profileId: string): string | null {
    return volatileStorage.getItem(`linkos_my_ticket_${profileId}`);
  },

  clearMyTicket(profileId: string) {
    volatileStorage.removeItem(`linkos_my_ticket_${profileId}`);
  },

  async compressCustomerPhoto(file: File, onProgress?: (pct: number) => void): Promise<string> {
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      throw new Error('Please upload a valid photo.');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Photo must be under 5MB.');
    }
    if (!(await hasValidImageMagicBytes(file))) {
      throw new Error('Selected file is not a valid image.');
    }

    onProgress?.(20);
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 320;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            URL.revokeObjectURL(objectUrl);
            reject(new Error('Could not process photo.'));
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          URL.revokeObjectURL(objectUrl);
          onProgress?.(65);
          const webp = canvas.toDataURL('image/webp', 0.78);
          if (!webp.startsWith('data:image/webp;')) {
            reject(new Error('Photo processing is not supported in this browser.'));
            return;
          }
          resolve(webp);
        } catch (err) {
          URL.revokeObjectURL(objectUrl);
          reject(err);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Could not read the selected photo.'));
      };
      img.src = objectUrl;
    });

    onProgress?.(100);
    return dataUrl;
  },

  // --- FILE UPLOAD ---
  async uploadImage(file: File, bucket: 'logos' | 'products' | 'avatars' | 'covers' | 'site-assets' = 'products', onProgress?: (pct: number) => void): Promise<string> {
    // Validate file type
    if (!isSupportedImageFile(file)) {
      throw new Error('Unsupported image format. Please choose another image.');
    }

    // Validate raw input size before browser-side conversion.
    const maxSize = getMaxRawImageBytes();
    if (file.size > maxSize) {
      throw new Error('Image size exceeds 20MB. Please choose a smaller image.');
    }

    if (!(await hasValidImageMagicBytes(file))) {
      throw new Error('Selected file is not a valid image.');
    }

    // Every stored image must be WebP. Avatars arrive
    // pre-cropped; covers/gallery/products are converted here with their
    // aspect ratio preserved.
    const stored = await ensureWebp(file);
    if (stored.type !== 'image/webp' || !stored.name.toLowerCase().endsWith('.webp')) {
      throw new Error('Could not process this image. Please try another one.');
    }
    onProgress?.(15);

    if (isSupabaseConfigured && supabase) {
      try {
        const targetBucket = bucket;
        const { data: authData, error: authError } = await supabase.auth.getUser();
        if (authError || !authData.user) throw new Error('Sign in before uploading media.');
        const fileName = `${Date.now()}_${crypto.randomUUID()}.webp`;
        const filePath = `${authData.user.id}/${fileName}`;

        await uploadWithProgress(targetBucket, filePath, stored, onProgress ? (p) => onProgress(15 + Math.round(p * 0.8)) : undefined, 'image/webp');
        const { data } = supabase.storage.from(targetBucket).getPublicUrl(filePath);
        if (data?.publicUrl) {
          onProgress?.(100);
          return data.publicUrl;
        }
      } catch (err) {
        // In a configured production backend, never persist a local data URL
        // after a failed server upload. That would bypass storage policies and
        // make the UI appear successful while Supabase has no media record.
        throw err instanceof Error ? err : new Error('Image upload failed.');
      }
    }

    onProgress?.(100);
    // Local fallback: convert to Data URL for instant rendering & preservation
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
      reader.readAsDataURL(stored);
    });
  },

  async uploadVideo(file: File, bucket: 'logos' | 'products' | 'avatars' = 'products', onProgress?: (pct: number) => void): Promise<string> {
    const validTypes = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-matroska', 'video/ogg'];
    if (!validTypes.includes(file.type)) {
      throw new Error('Unsupported video format. Please upload MP4, WEBM, MOV, or MKV.');
    }

    // Validate size (max 100MB)
    const maxSize = 100 * 1024 * 1024;
    if (file.size > maxSize) {
      throw new Error('Video size exceeds 100MB. Please choose a smaller video.');
    }

    if (!(await hasValidVideoMagicBytes(file))) {
      throw new Error('Selected file is not a valid video.');
    }

    // Every stored video becomes WebM. Re-encoding runs in the browser with
    // MediaRecorder; if the browser cannot re-encode, the original is kept.
    const stored = await (async (): Promise<File> => {
      if (file.type === 'video/webm') return file;
      if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported('video/webm')) return file;
      try {
        const url = URL.createObjectURL(file);
        const video = document.createElement('video');
        video.src = url;
        video.preload = 'auto';
        await new Promise<void>((resolve, reject) => {
          video.onloadedmetadata = () => resolve();
          video.onerror = () => reject(new Error('decode failed'));
        });

        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth || 1280;
        canvas.height = video.videoHeight || 720;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('canvas unavailable');

        const stream = canvas.captureStream(30);
        try {
          const ac = new AudioContext();
          await ac.resume();
          const source = ac.createMediaElementSource(video);
          const dest = ac.createMediaStreamDestination();
          source.connect(dest);
          dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
        } catch {
          /* silent video is acceptable */
        }

        const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
          ? 'video/webm;codecs=vp9,opus'
          : 'video/webm';
        const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2500000 });
        const chunks: Blob[] = [];
        recorder.ondataavailable = (e) => {
          if (e.data.size) chunks.push(e.data);
        };
        const stopped = new Promise<void>((resolve) => {
          recorder.onstop = () => resolve();
        });
        const draw = () => {
          if (video.ended) return;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          requestAnimationFrame(draw);
        };

        video.currentTime = 0;
        // Conversion is real-time playback; report it as the first half of the bar.
        video.ontimeupdate = () => {
          if (video.duration) onProgress?.(Math.round((video.currentTime / video.duration) * 50));
        };
        try {
          await video.play();
        } catch {
          video.muted = true;
          await video.play();
        }
        recorder.start(250);
        draw();
        await new Promise<void>((resolve) => {
          video.onended = () => resolve();
        });
        recorder.stop();
        await stopped;
        URL.revokeObjectURL(url);

        const blob = new Blob(chunks, { type: 'video/webm' });
        if (!blob.size) return file;
        const name = `${file.name.replace(/\.[^.]+$/, '')}.webm`;
        return new File([blob], name, { type: 'video/webm' });
      } catch {
        return file;
      }
    })();

    if (isSupabaseConfigured && supabase) {
      try {
        const targetBucket = bucket === 'avatars' ? 'logos' : bucket;
        const { data: authData, error: authError } = await supabase.auth.getUser();
        if (authError || !authData.user) throw new Error('Sign in before uploading media.');
        const videoExtMap: Record<string, string> = {
          'video/mp4': 'mp4',
          'video/webm': 'webm',
          'video/quicktime': 'mov',
          'video/x-matroska': 'mkv',
          'video/ogg': 'ogg',
        };
        const fileExt = videoExtMap[stored.type] || 'webm';
        const fileName = `${Date.now()}_${crypto.randomUUID()}.${fileExt}`;
        const filePath = `${authData.user.id}/${fileName}`;

        await uploadWithProgress(targetBucket, filePath, stored, onProgress ? (p) => onProgress(50 + Math.round(p * 0.5)) : undefined, stored.type);
        const { data } = supabase.storage.from(targetBucket).getPublicUrl(filePath);
        if (data?.publicUrl) {
          onProgress?.(100);
          return data.publicUrl;
        }
      } catch (err) {
        throw err instanceof Error ? err : new Error('Video upload failed.');
      }
    }

    onProgress?.(100);
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
      reader.readAsDataURL(stored);
    });
  },
};
