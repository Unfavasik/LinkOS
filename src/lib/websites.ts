import { supabase, isSupabaseConfigured } from './supabase';
import { fetchFromPublicEdgeCache } from './publicEdgeCache';
import { getTemplateById, type PageTemplate } from '../data/templates';
import { StorageService } from './storage';
import { fetchTemplateOverrides, isProTemplate, mergeTemplate } from './templateService';
import {
  getLivePlanEntitlements,
  nextUpgradeTier,
  PlanLimitError,
  sanitizeProductForPlan,
  sanitizeProfileForPlan,
} from './planLimits';
import {
  RESERVED_PUBLIC_SLUGS,
  displaySlugUrl,
  isValidPublicSlug,
  normalizePublicSlug,
} from './siteConfig';
import {
  parsePublicWebsiteRow,
  parseResolvedCustomDomainPayload,
  parseResolvedPublicSlugPayload,
  type PublicWebsiteRecord,
  type ResolvedCustomDomainResult,
  type ResolvedPublicSlugResult,
} from './publicResolution';
import type { Product, Profile } from '../types';

export type WebsiteRecord = PublicWebsiteRecord;

export interface WebsiteSummary {
  id: string;
  name: string;
  slug: string;
  status: 'draft' | 'live';
  is_suspended: boolean;
  suspended_at?: string | null;
  plan_paused: boolean;
  plan_paused_at?: string | null;
  plan_paused_reason?: string | null;
  was_live_before_pause: boolean;
  template_id: string;
  template_name: string;
  cover: string;
  updated_at: string;
  views: number;
}

const toRecord = parsePublicWebsiteRow;

/** Website ownership always comes from the authenticated Supabase session. */
async function currentUserId(): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return data.user?.id ?? null;
}
/** Build a Profile-shaped content snapshot for a new website.
 *  Design (theme, layout, fonts) comes from the template; all business
 *  content is prefilled from the user's existing My Page profile so the
 *  website starts with the same data the My Page editor shows. Templates
 *  are never modified — each website gets its own copy. */
export function templateContentSnapshot(
  tpl: PageTemplate,
  name: string,
  profile?: Profile | null,
): Profile {
  const p = profile ?? null;
  return {
    id: p?.id ?? '',
    user_id: p?.id ?? '',
    business_name: name || p?.business_name || '',
    username: '',
    category: p?.category || tpl.category,
    description: p?.description ?? '',
    logo_url: p?.logo_url ?? '',
    cover_url: p?.cover_url ?? '',
    bio: p?.bio ?? '',
    phone: p?.phone ?? '',
    whatsapp: p?.whatsapp ?? '',
    whatsapp_message: p?.whatsapp_message ?? '',
    email: p?.email ?? '',
    website: p?.website ?? '',
    address: p?.address ?? '',
    city: p?.city ?? '',
    state: p?.state ?? '',
    country: p?.country ?? '',
    theme: tpl.theme,
    accent_color: tpl.accent_color,
    button_style: tpl.button_style,
    font_family: tpl.font_family,
    template_id: tpl.id,
    layout: tpl.layout,
    plan: 'free',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  } as Profile;
}

export const RESERVED_SLUGS = RESERVED_PUBLIC_SLUGS;

export interface SlugCheckOptions {
  excludeWebsiteId?: string;
  currentSlug?: string;
  excludeProfileId?: string;
}

function randomSlugSuffix(length = 6): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < length; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

export function slugify(base: string): string {
  return (
    base
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'site'
  );
}

/** Check global availability of a slug across BOTH Supabase `websites` and `profiles`. */
export async function isSlugAvailable(
  slug: string,
  options?: SlugCheckOptions,
): Promise<boolean> {
  const clean = slugify(slug);
  if (!clean || clean.length < 4) return false;
  if (RESERVED_SLUGS.has(clean)) return false;

  // Editing an existing website and keeping its current slug is always allowed
  if (options?.currentSlug && clean === slugify(options.currentSlug)) {
    return true;
  }

  if (!isSupabaseConfigured || !supabase) return false;

  // 1. Check `websites` table (RPC first, then table fallback)
  let websiteChecked = false;
  try {
    const { data, error } = await supabase.rpc('is_linkos_slug_available', { p_slug: clean });
    if (!error && typeof data === 'boolean') {
      websiteChecked = true;
      if (!data) {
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
    // Try direct fallback lookup below
  }

  if (!websiteChecked) {
    try {
      const { data: rows, error } = await supabase
        .from('public_websites')
        .select('id')
        .ilike('slug', clean)
        .limit(5);
      if (!error && Array.isArray(rows)) {
        const taken = options?.excludeWebsiteId
          ? rows.some((row) => row.id !== options.excludeWebsiteId)
          : rows.length > 0;
        if (taken) return false;
      } else {
        return false;
      }
    } catch {
      return false;
    }
  }

  // 2. Also ensure no other user's profile already uses this handle
  const profileFree = await StorageService.checkUsernameAvailability(
    clean,
    options?.excludeProfileId,
    { skipWebsiteCheck: true },
  );
  return profileFree;
}

/** Generate a readable random slug verified as globally available in Supabase. */
export async function generateRandomAvailableSlug(
  prefix = 'site',
  options?: SlugCheckOptions,
): Promise<string> {
  const cleanPrefix =
    prefix
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 12) || 'site';

  for (let i = 0; i < 8; i++) {
    const candidate = `${cleanPrefix}-${randomSlugSuffix(6)}`;
    if (await isSlugAvailable(candidate, options)) {
      return candidate;
    }
  }
  return `${cleanPrefix}-${Date.now().toString(36).slice(-6)}${randomSlugSuffix(2)}`;
}

/** Suggest up to 3 globally available slugs derived from the user's chosen name. */
export async function suggestSlugs(
  base: string,
  options?: SlugCheckOptions,
): Promise<string[]> {
  const clean = slugify(base).slice(0, 22);
  if (!clean) return [];
  const candidates = [
    `${clean}-2`,
    `${clean}-3`,
    `${clean}-official`,
    `${clean}-hq`,
    `${clean}-online`,
    `${clean}-${randomSlugSuffix(4)}`,
    `${clean}-${randomSlugSuffix(4)}`,
  ];
  const available: string[] = [];
  for (const candidate of candidates) {
    if (candidate.length >= 4 && (await isSlugAvailable(candidate, options))) {
      available.push(candidate);
    }
    if (available.length >= 3) break;
  }
  return available;
}

async function uniqueSlug(base: string, options?: SlugCheckOptions): Promise<string> {
  const clean = slugify(base);
  if (clean.length < 4) return generateRandomAvailableSlug(clean || 'site', options);
  if (!isSupabaseConfigured || !supabase) return `${clean}-${Date.now().toString(36)}`;
  let candidate = clean;
  for (let i = 0; i < 20; i++) {
    if (await isSlugAvailable(candidate, options)) return candidate;
    candidate = `${clean}-${randomSlugSuffix(4)}`;
  }
  return `${clean}-${Date.now().toString(36)}`;
}

export async function fetchMyWebsites(): Promise<WebsiteRecord[]> {
  const uid = await currentUserId();
  if (!uid || !supabase) return [];
  const { data, error } = await supabase
    .from('websites')
    .select('*')
    .eq('owner_id', uid)
    .order('updated_at', { ascending: false });
  if (error) {
    console.log('[v0] fetchMyWebsites failed:', error.message);
    return [];
  }
  return (data ?? []).map(toRecord);
}

const WEBSITE_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function fetchWebsite(idOrSlug: string): Promise<WebsiteRecord | null> {
  if (!isSupabaseConfigured || !supabase || !(await currentUserId())) return null;
  const clean = idOrSlug.trim();
  if (!clean) return null;
  const query = supabase.from('websites').select('*');
  const { data, error } = WEBSITE_UUID_RE.test(clean)
    ? await query.eq('id', clean).maybeSingle()
    : await query.ilike('slug', clean.toLowerCase()).limit(1).maybeSingle();
  if (error || !data) {
    console.log('[v0] fetchWebsite failed:', error?.message);
    return null;
  }
  return toRecord(data);
}

async function fetchLiveWebsiteBySlugFromView(clean: string): Promise<WebsiteRecord | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase
    .from('public_websites')
    .select('*')
    .ilike('slug', clean)
    .eq('status', 'live')
    .maybeSingle();
  if (error) {
    if (error.code === 'PGRST116') return null;
    if (error instanceof Error) throw error;
    throw new Error((error as { message?: string }).message || 'Failed to load website');
  }
  if (!data) return null;
  return toRecord(data);
}

export async function fetchLiveWebsiteBySlug(slug: string): Promise<WebsiteRecord | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const clean = normalizePublicSlug(slug);
  if (!isValidPublicSlug(clean)) return null;
  try {
    const { data, error } = await supabase.rpc('resolve_linkos_public_slug', {
      p_slug: clean,
    });
    if (!error) {
      const resolved = parseResolvedPublicSlugPayload(data, clean);
      return resolved?.kind === 'website' ? resolved.website : null;
    }
    const isMissingRpc =
      error.code === 'PGRST202' ||
      error.code === '42883' ||
      (typeof error.message === 'string' && error.message.includes('Could not find the function'));
    if (!isMissingRpc) {
      if (error instanceof Error) throw error;
      throw new Error((error as { message?: string }).message || 'Failed to load website');
    }
  } catch (err) {
    // Only fall back when RPC is not deployed yet; rethrow network/Supabase errors
    const code = (err as { code?: string } | null)?.code;
    const msg = err instanceof Error ? err.message : '';
    const isMissingRpc = code === 'PGRST202' || code === '42883' || msg.includes('Could not find the function');
    if (!isMissingRpc) throw err;
  }
  return fetchLiveWebsiteBySlugFromView(clean);
}

export async function isPublicSlugSuspended(slug: string): Promise<boolean> {
  const clean = normalizePublicSlug(slug);
  if (!isValidPublicSlug(clean) || !isSupabaseConfigured || !supabase) return false;
  const { data, error } = await supabase.rpc('resolve_linkos_public_slug', { p_slug: clean });
  return !error && parseResolvedPublicSlugPayload(data, clean)?.kind === 'suspended';
}

export type ResolvedPublicSlug = ResolvedPublicSlugResult;

/**
 * Resolve any public root slug (`/<slug>` or `/site/<slug>`) safely.
 * Calls the server-side `resolve_linkos_public_slug` RPC first (which reads only
 * published/non-suspended rows from security-barrier views), falling back to
 * `public_websites` + `public_profiles` when the migration has not been applied yet.
 */
export async function resolvePublicSlug(rawSlug: string): Promise<ResolvedPublicSlug | null> {
  const clean = normalizePublicSlug(rawSlug);
  if (!isValidPublicSlug(clean)) return null;

  if (isSupabaseConfigured && supabase) {
    const edgeData = await fetchFromPublicEdgeCache<unknown>('public-slug', { slug: clean });
    if (edgeData !== null) {
      const parsed = parseResolvedPublicSlugPayload(edgeData, clean);
      if (parsed) return parsed;
    }
    const { data, error } = await supabase.rpc('resolve_linkos_public_slug', {
      p_slug: clean,
    });
    if (!error) {
      return parseResolvedPublicSlugPayload(data, clean);
    }
    const isMissingRpc =
      error.code === 'PGRST202' ||
      error.code === '42883' ||
      (typeof error.message === 'string' && error.message.includes('Could not find the function'));
    if (!isMissingRpc) {
      if (error instanceof Error) throw error;
      throw new Error((error as { message?: string }).message || 'Failed to resolve public slug');
    }
  }

  const site = await fetchLiveWebsiteBySlugFromView(clean);
  if (site) return { kind: 'website', website: site };

  const prof = await StorageService.getProfileByUsername(clean);
  if (prof) return { kind: 'profile', profile: prof };

  return null;
}

/**
 * Resolve an external custom domain hostname (e.g. `myshop.in`) to a live
 * published website via the server-side `resolve_linkos_custom_domain` RPC.
 */
export type ResolvedCustomDomain = ResolvedCustomDomainResult;

export async function resolvePublicCustomDomain(rawHost: string): Promise<ResolvedCustomDomain | null> {
  const cleanHost = (rawHost || '').trim().toLowerCase().replace(/:\d+$/, '');
  if (!cleanHost || !isSupabaseConfigured || !supabase) return null;

  try {
    const edgeData = await fetchFromPublicEdgeCache<unknown>('public-domain', { host: cleanHost });
    if (edgeData !== null) {
      const parsed = parseResolvedCustomDomainPayload(edgeData, cleanHost);
      if (parsed) return parsed;
    }
    const { data, error } = await supabase.rpc('resolve_linkos_custom_domain', {
      p_domain: cleanHost,
    });
    if (!error) {
      return parseResolvedCustomDomainPayload(data, cleanHost);
    }
  } catch {
    // RPC not deployed yet or domain not verified
  }
  return null;
}

export class DuplicateTemplateError extends Error {
  existingWebsite: WebsiteRecord;
  constructor(templateName: string, existingWebsite: WebsiteRecord) {
    super(
      `You already created a website ("${existingWebsite.name}") using the ${templateName} template. Please delete that website first before creating a new one with this template.`,
    );
    this.name = 'DuplicateTemplateError';
    this.existingWebsite = existingWebsite;
  }
}

export function findWebsiteByTemplate(
  websites: WebsiteRecord[],
  templateId: string,
): WebsiteRecord | undefined {
  return websites.find((w) => w.template_id === templateId);
}

async function assertCanCreateWebsite(templateId: string) {
  const profile = await StorageService.getCurrentUserProfile().catch(() => null);
  const entitlements = await getLivePlanEntitlements(
    profile || StorageService.getActiveUser()?.plan || 'free',
  );
  const existingSites = await fetchMyWebsites();

  const existingForTemplate = findWebsiteByTemplate(existingSites, templateId);
  if (existingForTemplate) {
    const tplName = getTemplateById(templateId)?.name || templateId;
    throw new DuplicateTemplateError(tplName, existingForTemplate);
  }

  if (
    entitlements.websiteLimit !== null &&
    existingSites.length >= entitlements.websiteLimit
  ) {
    const upgradeTo = nextUpgradeTier(entitlements.planId) || 'pro';
    throw new PlanLimitError(
      `Your ${entitlements.planName} plan includes up to ${entitlements.websiteLimit} website${entitlements.websiteLimit === 1 ? '' : 's'}. Upgrade to ${upgradeTo === 'starter' ? 'Starter' : 'Pro'} to create more.`,
      'WEBSITE_LIMIT',
      upgradeTo,
    );
  }

  const baseTpl = getTemplateById(templateId);
  if (baseTpl) {
    const overrides = await fetchTemplateOverrides().catch(
      (): Awaited<ReturnType<typeof fetchTemplateOverrides>> => ({}),
    );
    const mergedTpl = mergeTemplate(baseTpl, overrides[baseTpl.id]);
    if (isProTemplate(mergedTpl) && !entitlements.canUsePremiumTemplates) {
      throw new PlanLimitError(
        `${mergedTpl.name} is a Premium template. Upgrade to Starter or Pro to use it.`,
        'PREMIUM_TEMPLATE',
        'starter',
      );
    }
  }

  return { profile, entitlements };
}

function sanitizeWebsiteSnapshot(
  content: Profile,
  entitlements: Awaited<ReturnType<typeof getLivePlanEntitlements>>,
  baseline?: Profile | null,
): Profile {
  const cleaned = sanitizeProfileForPlan(content, entitlements, baseline) as Profile & {
    products?: Product[];
  };
  if (Array.isArray(cleaned.products)) {
    const limited =
      entitlements.productLimit !== null
        ? cleaned.products.slice(0, entitlements.productLimit)
        : cleaned.products;
    cleaned.products = limited.map((p) => sanitizeProductForPlan(p, entitlements));
  }
  return cleaned;
}

/** Create a user-owned website from fully-customized wizard content.
 *  Used by the apply wizard's Create Website flow: the wizard collects all
 *  content (prefilled from the user's My Page) and we store it as this
 *  website's own snapshot. The template library is never modified. */
export async function createWebsiteFromContent(
  templateId: string,
  name: string,
  content: Profile,
  preferredSlug?: string,
  options?: { strictSlug?: boolean },
): Promise<WebsiteRecord | null> {
  const uid = await currentUserId();
  const tpl = getTemplateById(templateId);
  if (!uid || !tpl || !supabase) return null;
  const { profile, entitlements } = await assertCanCreateWebsite(templateId);
  const sanitizedContent = sanitizeWebsiteSnapshot(content, entitlements);

  let slug: string;
  if (preferredSlug?.trim() && options?.strictSlug) {
    const clean = slugify(preferredSlug.trim());
    if (clean.length < 4) {
      throw new Error('Page address must be at least 4 characters.');
    }
    const available = await isSlugAvailable(clean, { excludeProfileId: profile?.id });
    if (!available) {
      throw new Error('This page address is already taken. Please choose another one.');
    }
    slug = clean;
  } else {
    slug = await uniqueSlug(preferredSlug?.trim() || name || tpl.name, {
      excludeProfileId: profile?.id,
    });
  }

  const { data, error } = await supabase
    .from('websites')
    .insert({
      owner_id: uid,
      template_id: tpl.id,
      name: name.trim() || tpl.name,
      slug,
      status: 'live',
      content: sanitizedContent,
    })
    .select('*')
    .maybeSingle();
  if (error) {
    if (error.code === '23505' || /duplicate key|unique constraint/i.test(error.message || '')) {
      throw new Error('This page address is already taken. Please choose another one.');
    }
    if (error.code === 'P0001' && error.message) {
      throw new Error(error.message);
    }
    console.log('[v0] createWebsiteFromContent Supabase insert failed:', error.message);
    return null;
  }
  if (!data) return null;
  return toRecord(data);
}

export async function createWebsiteFromTemplate(
  templateId: string,
  name: string,
): Promise<WebsiteRecord | null> {
  const uid = await currentUserId();
  const tpl = getTemplateById(templateId);
  if (!uid || !tpl || !isSupabaseConfigured || !supabase) return null;
  const { profile, entitlements } = await assertCanCreateWebsite(templateId);
  const slug = await uniqueSlug(name || tpl.name, { excludeProfileId: profile?.id });
  // Prefill content from the user's My Page profile so the new website
  // starts with the same business data the My Page editor shows.
  const rawContent = templateContentSnapshot(tpl, name || tpl.name, profile);
  const content = sanitizeWebsiteSnapshot(rawContent, entitlements);
  const { data, error } = await supabase
    .from('websites')
    .insert({ owner_id: uid, template_id: tpl.id, name: name || tpl.name, slug, status: 'draft', content })
    .select('*')
    .maybeSingle();
  if (error) {
    if (error.code === '23505' || /duplicate key|unique constraint/i.test(error.message || '')) {
      throw new Error('This page address is already taken. Please choose another one.');
    }
    if (error.code === 'P0001' && error.message) {
      throw new Error(error.message);
    }
    console.log('[v0] createWebsiteFromTemplate failed:', error.message);
    return null;
  }
  if (!data) return null;
  return toRecord(data);
}

export async function updateWebsite(
  id: string,
  patch: Partial<Pick<WebsiteRecord, 'name' | 'slug' | 'status' | 'content'>>,
): Promise<WebsiteRecord | null> {
  if (!isSupabaseConfigured || !supabase || !(await currentUserId())) return null;
  const [existing, profile] = await Promise.all([
    fetchWebsite(id),
    StorageService.getCurrentUserProfile().catch(() => null),
  ]);
  if (existing?.is_suspended) {
    throw new Error('This website is suspended by administration and cannot be edited.');
  }
  const entitlements = await getLivePlanEntitlements(
    profile || StorageService.getActiveUser()?.plan || 'free',
  );

  const safePatch: Partial<Pick<WebsiteRecord, 'name' | 'slug' | 'status' | 'content'>> = {};
  if (patch.name !== undefined) safePatch.name = patch.name;
  if (patch.slug !== undefined) safePatch.slug = patch.slug;
  if (patch.status !== undefined) safePatch.status = patch.status;
  if (patch.content !== undefined) safePatch.content = patch.content;
  if (safePatch.slug !== undefined) {
    const cleanSlug = slugify(safePatch.slug);
    const existingSlug = existing?.slug?.trim().toLowerCase() || '';
    if (cleanSlug !== existingSlug) {
      if (!entitlements.canUseCustomDomain) {
        throw new PlanLimitError(
          'Customizing your website URL requires the Starter or Pro plan.',
          'FEATURE_LOCKED',
          'starter',
        );
      }
      if (cleanSlug.length < 4) {
        throw new Error('URL slug must be at least 4 characters.');
      }
      const available = await isSlugAvailable(cleanSlug, {
        excludeWebsiteId: id,
        currentSlug: existing?.slug,
        excludeProfileId: profile?.id,
      });
      if (!available) {
        throw new Error('This URL slug is already taken. Please choose another one.');
      }
      safePatch.slug = cleanSlug;
    } else if (existing?.slug) {
      safePatch.slug = existing.slug;
    }
  }
  if (safePatch.content) {
    safePatch.content = sanitizeWebsiteSnapshot(
      safePatch.content,
      entitlements,
      existing?.content ?? null,
    );
  }

  if (safePatch.status === 'live' && existing) {
    if (existing.plan_paused) {
      throw new PlanLimitError(
        `This website is paused because your ${entitlements.planName} plan includes up to ${entitlements.websiteLimit ?? 1} live website${entitlements.websiteLimit === 1 ? '' : 's'}. Switch it to your active site or upgrade to publish all sites.`,
        'WEBSITE_LIMIT',
        nextUpgradeTier(entitlements.planId) || 'pro',
      );
    }
    if (existing.status !== 'live' && entitlements.websiteLimit !== null) {
      const allSites = await fetchMyWebsites();
      const otherLiveCount = allSites.filter(
        (s) => s.id !== existing.id && !s.is_suspended && !s.plan_paused && s.status === 'live',
      ).length;
      if (otherLiveCount >= entitlements.websiteLimit) {
        throw new PlanLimitError(
          `Your ${entitlements.planName} plan allows up to ${entitlements.websiteLimit} live website${entitlements.websiteLimit === 1 ? '' : 's'}. Swap your active website or upgrade to publish more.`,
          'WEBSITE_LIMIT',
          nextUpgradeTier(entitlements.planId) || 'pro',
        );
      }
    }
  }

  const { data, error } = await supabase
    .from('websites')
    .update({ ...safePatch, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .maybeSingle();
  if (error) {
    if (error.code === '23505' || /duplicate key|unique constraint/i.test(error.message || '')) {
      throw new Error('This URL slug is already taken. Please choose another one.');
    }
    if (error.code === 'P0001' && error.message) {
      throw new PlanLimitError(
        error.message,
        'WEBSITE_LIMIT',
        nextUpgradeTier(entitlements.planId) || 'pro',
      );
    }
    console.log('[v0] updateWebsite failed:', error.message);
    return null;
  }
  if (!data) return null;
  return toRecord(data);
}

export async function setWebsiteStatus(id: string, status: 'draft' | 'live'): Promise<boolean> {
  const updated = await updateWebsite(id, { status });
  return updated?.status === status;
}

export interface PlanLifecycleSyncResult {
  ok: boolean;
  effective_plan?: string;
  plan_status?: string;
  previous_plan?: string | null;
  live_count?: number;
  paused_count?: number;
  newly_paused?: number;
  restored_count?: number;
}

/**
 * Sync the signed-in user's plan expiry / grace / website pause state in Supabase.
 * Silently returns null if the migration RPC has not been applied yet.
 */
export async function syncMyPlanLifecycle(): Promise<PlanLifecycleSyncResult | null> {
  if (!isSupabaseConfigured || !supabase || !(await currentUserId())) return null;
  try {
    const { data, error } = await supabase.rpc('sync_my_plan_lifecycle');
    if (error || !data || typeof data !== 'object') return null;
    return data as PlanLifecycleSyncResult;
  } catch {
    return null;
  }
}

/**
 * Atomically swap which website occupies an active live slot under the user's
 * current plan limit (e.g. choosing which 1 of 5 websites stays live on Free).
 */
export async function selectActivePlanWebsite(
  websiteId: string,
): Promise<{ ok: boolean; activatedId?: string; pausedIds?: string[]; error?: string }> {
  if (!isSupabaseConfigured || !supabase || !(await currentUserId())) {
    return { ok: false, error: 'Please sign in to manage your websites.' };
  }
  const { data, error } = await supabase.rpc('select_active_plan_website', {
    p_website_id: websiteId,
  });
  if (error) {
    return { ok: false, error: error.message || 'Could not switch active website.' };
  }
  const payload = (data ?? {}) as {
    ok?: boolean;
    activated_id?: string;
    paused_ids?: string[];
  };
  return {
    ok: payload.ok !== false,
    activatedId: payload.activated_id || websiteId,
    pausedIds: Array.isArray(payload.paused_ids) ? payload.paused_ids : [],
  };
}

export async function deleteWebsite(id: string): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase || !(await currentUserId())) return false;
  const { error } = await supabase.from('websites').delete().eq('id', id);
  if (error) {
    console.log('[v0] deleteWebsite failed:', error.message);
    return false;
  }
  return true;
}

export function websiteUrl(w: Pick<WebsiteRecord, 'slug'>): string {
  return displaySlugUrl(w.slug);
}

export function summarize(w: WebsiteRecord): WebsiteSummary {
  const tpl = getTemplateById(w.template_id);
  return {
    id: w.id,
    name: w.name,
    slug: w.slug,
    status: w.status,
    is_suspended: Boolean(w.is_suspended),
    suspended_at: w.suspended_at ?? null,
    plan_paused: Boolean(w.plan_paused),
    plan_paused_at: w.plan_paused_at ?? null,
    plan_paused_reason: w.plan_paused_reason ?? null,
    was_live_before_pause: Boolean(w.was_live_before_pause),
    template_id: w.template_id,
    template_name: tpl?.name || w.template_id || 'Custom',
    cover: w.content?.cover_url || w.content?.logo_url || '/images/cafe/cover.webp',
    updated_at: w.updated_at,
    views: 0,
  };
}
