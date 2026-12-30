import useSWR from 'swr';
import { DEFAULT_PLAN_CATALOG, fetchPublicPlans, type PlanCatalogEntry } from './plans';
import { swrOptionsFor } from './cacheConfig';
import {
  evaluatePlanLifecycle,
  type PlanLifecycleProfileInput,
  type PlanLifecycleSnapshot,
} from './planLifecycle';
import type { PlanTier, Profile, Product } from '../types';
export type { PlanTier };

export type PlanFeatureKey =
  | 'premium_templates'
  | 'remove_branding'
  | 'custom_domain'
  | 'external_domain'
  | 'contact_location'
  | 'photo_gallery'
  | 'basic_analytics'
  | 'advanced_customization'
  | 'booking_whatsapp'
  | 'discounts_offers'
  | 'customer_reviews'
  | 'social_links'
  | 'priority_support';

export interface PlanEntitlements {
  planId: PlanTier;
  planName: string;
  catalogEntry: PlanCatalogEntry;
  websiteLimit: number | null;
  productLimit: number | null;
  canUsePremiumTemplates: boolean;
  canRemoveBranding: boolean;
  canUseCustomDomain: boolean;
  canUseExternalDomain: boolean;
  canUseContactLocation: boolean;
  canUsePhotoGallery: boolean;
  canUseAnalytics: boolean;
  canUseAdvancedCustomization: boolean;
  canUseBookingAndWhatsappCta: boolean;
  canUseDiscounts: boolean;
  canUseReviews: boolean;
  canUseSocialLinks: boolean;
  hasPrioritySupport: boolean;
  features: string[];
}

export class PlanLimitError extends Error {
  readonly code:
    | 'WEBSITE_LIMIT'
    | 'PRODUCT_LIMIT'
    | 'PREMIUM_TEMPLATE'
    | 'FEATURE_LOCKED';
  readonly requiredPlan: PlanTier;

  constructor(
    message: string,
    code: 'WEBSITE_LIMIT' | 'PRODUCT_LIMIT' | 'PREMIUM_TEMPLATE' | 'FEATURE_LOCKED',
    requiredPlan: PlanTier = 'starter',
  ) {
    super(message);
    this.name = 'PlanLimitError';
    this.code = code;
    this.requiredPlan = requiredPlan;
  }
}

export function normalizePlanTier(raw?: string | null): PlanTier {
  const clean = (raw || '').trim().toLowerCase();
  if (clean === 'pro' || clean === 'business' || clean === 'enterprise') return 'pro';
  if (clean === 'starter' || clean === 'plus') return 'starter';
  return 'free';
}

export function planDisplayName(tier: PlanTier): string {
  if (tier === 'pro') return 'Pro';
  if (tier === 'starter') return 'Starter';
  return 'Free';
}

/** Resolve the full feature set for a plan, expanding "Everything in Starter". */
function expandPlanFeatures(entry: PlanCatalogEntry, catalog: PlanCatalogEntry[]): Set<string> {
  const set = new Set<string>();
  const addNormalized = (items: string[]) => {
    for (const item of items) {
      const clean = item.trim().toLowerCase();
      if (clean) set.add(clean);
    }
  };
  addNormalized(entry.features || []);
  if ([...set].some((f) => f.includes('everything in starter'))) {
    const starter = catalog.find((c) => c.id === 'starter');
    if (starter) addNormalized(starter.features || []);
  }
  return set;
}

function hasFeatureMatch(features: Set<string>, patterns: string[]): boolean {
  for (const feat of features) {
    for (const pattern of patterns) {
      if (feat.includes(pattern)) return true;
    }
  }
  return false;
}

/**
 * Compute authoritative capabilities and numeric quotas for a plan tier
 * against the live admin-configurable plan catalog.
 */
export function resolvePlanEntitlements(
  rawPlan?: string | null,
  catalog: PlanCatalogEntry[] = DEFAULT_PLAN_CATALOG,
): PlanEntitlements {
  const safeCatalog = catalog.length > 0 ? catalog : DEFAULT_PLAN_CATALOG;
  const planId = normalizePlanTier(rawPlan);
  const entry =
    safeCatalog.find((p) => p.id === planId) ||
    DEFAULT_PLAN_CATALOG.find((p) => p.id === planId) ||
    DEFAULT_PLAN_CATALOG[0];

  const expanded = expandPlanFeatures(entry, safeCatalog);

  const canUsePremiumTemplates =
    hasFeatureMatch(expanded, ['premium template']) || planId === 'starter' || planId === 'pro';
  const normalizedOwnFeatures = new Set(
    (entry.features || []).map((f) => f.trim().toLowerCase()),
  );
  const canRemoveBranding =
    hasFeatureMatch(expanded, ['remove linkos branding', 'remove branding']) &&
    !normalizedOwnFeatures.has('linkos branding');
  const canUseCustomDomain = hasFeatureMatch(expanded, ['custom domain']);
  const canUseExternalDomain = planId === 'pro';
  const canUseContactLocation = hasFeatureMatch(expanded, ['contact & location', 'contact and location']);
  const canUsePhotoGallery = hasFeatureMatch(expanded, ['photo gallery', 'gallery']);
  const canUseAnalytics = hasFeatureMatch(expanded, ['analytics']);
  const canUseAdvancedCustomization = hasFeatureMatch(expanded, ['advanced customization']);
  const canUseBookingAndWhatsappCta = hasFeatureMatch(expanded, ['online booking', 'whatsapp cta']);
  const canUseDiscounts = hasFeatureMatch(expanded, ['discounts & offers', 'discount', 'offer']);
  const canUseReviews = hasFeatureMatch(expanded, ['customer review', 'reviews']);
  const canUseSocialLinks = hasFeatureMatch(expanded, ['social media']);
  const hasPrioritySupport = hasFeatureMatch(expanded, ['priority support']);

  return {
    planId,
    planName: entry.name || planDisplayName(planId),
    catalogEntry: entry,
    websiteLimit: entry.website_limit ?? null,
    productLimit: entry.product_limit ?? null,
    canUsePremiumTemplates:
      planId === 'free' ? hasFeatureMatch(expanded, ['premium template']) : canUsePremiumTemplates,
    canRemoveBranding:
      planId === 'free'
        ? hasFeatureMatch(expanded, ['remove linkos branding', 'remove branding'])
        : canRemoveBranding || hasFeatureMatch(expanded, ['remove linkos branding']),
    canUseCustomDomain,
    canUseExternalDomain,
    canUseContactLocation,
    canUsePhotoGallery,
    canUseAnalytics,
    canUseAdvancedCustomization,
    canUseBookingAndWhatsappCta,
    canUseDiscounts,
    canUseReviews,
    canUseSocialLinks,
    hasPrioritySupport,
    features: entry.features || [],
  };
}

export function requiredPlanForFeature(
  feature: PlanFeatureKey,
  catalog: PlanCatalogEntry[] = DEFAULT_PLAN_CATALOG,
): PlanTier {
  const tiers: PlanTier[] = ['free', 'starter', 'pro'];
  for (const tier of tiers) {
    const ent = resolvePlanEntitlements(tier, catalog);
    if (isFeatureAllowed(ent, feature)) return tier;
  }
  return 'pro';
}

export function isFeatureAllowed(ent: PlanEntitlements, feature: PlanFeatureKey): boolean {
  switch (feature) {
    case 'premium_templates':
      return ent.canUsePremiumTemplates;
    case 'remove_branding':
      return ent.canRemoveBranding;
    case 'custom_domain':
      return ent.canUseCustomDomain;
    case 'external_domain':
      return ent.canUseExternalDomain;
    case 'contact_location':
      return ent.canUseContactLocation;
    case 'photo_gallery':
      return ent.canUsePhotoGallery;
    case 'basic_analytics':
      return ent.canUseAnalytics;
    case 'advanced_customization':
      return ent.canUseAdvancedCustomization;
    case 'booking_whatsapp':
      return ent.canUseBookingAndWhatsappCta;
    case 'discounts_offers':
      return ent.canUseDiscounts;
    case 'customer_reviews':
      return ent.canUseReviews;
    case 'social_links':
      return ent.canUseSocialLinks;
    case 'priority_support':
      return ent.hasPrioritySupport;
  }
}

export function nextUpgradeTier(current: PlanTier): PlanTier | null {
  if (current === 'free') return 'starter';
  if (current === 'starter') return 'pro';
  return null;
}

/**
 * Determines whether the "Powered by Linkos" footer should be displayed.
 * Shown by default on all templates & websites; Pro/eligible plans can hide it
 * by setting `profile.show_branding = false`.
 */
export function shouldShowLinkosBranding(
  profile: Pick<Profile, 'show_branding'> | null | undefined,
  entitlements: Pick<PlanEntitlements, 'canRemoveBranding'>,
): boolean {
  if (!entitlements.canRemoveBranding) return true;
  return profile?.show_branding !== false;
}

/**
 * Strip fields that the user's plan is not allowed to configure or publish.
 * Used both when persisting profiles/websites and when rendering public pages.
 */
export function sanitizeProfileForPlan(
  profile: Profile,
  ent: PlanEntitlements,
  baseline?: Profile | null,
): Profile {
  const next: Profile = { ...profile, plan: ent.planId };

  if (!ent.canUsePhotoGallery) {
    next.gallery = baseline ? (baseline.gallery ?? []) : [];
  }
  if (!ent.canUseContactLocation) {
    next.google_maps_url = baseline ? (baseline.google_maps_url ?? '') : '';
    next.business_hours = baseline ? (baseline.business_hours ?? []) : [];
    if (!baseline && Array.isArray(next.quick_actions)) {
      next.quick_actions = next.quick_actions.filter((a) => a !== 'Directions');
    }
  }
  if (!ent.canUseReviews) {
    next.reviews = baseline ? (baseline.reviews ?? []) : [];
  }
  if (!ent.canUseSocialLinks) {
    next.social_links = baseline ? (baseline.social_links ?? []) : [];
    next.instagram = baseline ? (baseline.instagram ?? '') : '';
    next.facebook = baseline ? (baseline.facebook ?? '') : '';
    next.youtube = baseline ? (baseline.youtube ?? '') : '';
    next.twitter = baseline ? (baseline.twitter ?? '') : '';
    next.custom_links = baseline ? (baseline.custom_links ?? []) : [];
  }
  if (!ent.canUseBookingAndWhatsappCta) {
    next.queue_enabled = baseline ? Boolean(baseline.queue_enabled) : false;
    next.whatsapp_enabled = baseline ? Boolean(baseline.whatsapp_enabled) : false;
    next.whatsapp_message = baseline ? (baseline.whatsapp_message ?? '') : '';
    if (!baseline && Array.isArray(next.quick_actions)) {
      next.quick_actions = next.quick_actions.filter((a) => a !== 'WhatsApp');
    } else if (baseline) {
      next.quick_actions = baseline.quick_actions ?? [];
    }
  }
  if (!ent.canUseAdvancedCustomization && baseline) {
    // Preserve template/existing design tokens instead of allowing manual overrides
    next.theme = baseline.theme;
    next.accent_color = baseline.accent_color;
    next.button_style = baseline.button_style;
    next.font_family = baseline.font_family;
    next.theme_mode = baseline.theme_mode || 'light';
  }

  if (!ent.canRemoveBranding) {
    next.show_branding = true;
  }

  return next;
}

/** Sanitize a product payload so discounts/offers cannot be saved on non-Pro plans. */
export function sanitizeProductForPlan<T extends Partial<Product>>(
  product: T,
  ent: PlanEntitlements,
): T {
  if (ent.canUseDiscounts) return product;
  return {
    ...product,
    discount_pct: undefined,
    offer_price: undefined,
  };
}

let cachedCatalog: PlanCatalogEntry[] | null = null;
let cachedAt = 0;

/** Async helper for service modules (`storage.ts`, `websites.ts`) with 30s memoization. */
export async function getLivePlanCatalog(): Promise<PlanCatalogEntry[]> {
  if (cachedCatalog && Date.now() - cachedAt < 30_000) return cachedCatalog;
  try {
    const live = await fetchPublicPlans();
    cachedCatalog = live;
    cachedAt = Date.now();
    return live;
  } catch {
    return DEFAULT_PLAN_CATALOG;
  }
}

export async function getLivePlanEntitlements(
  rawPlanOrProfile?: string | PlanLifecycleProfileInput | null,
): Promise<PlanEntitlements> {
  const catalog = await getLivePlanCatalog();
  const profileInput: PlanLifecycleProfileInput | null =
    typeof rawPlanOrProfile === 'string'
      ? { plan: rawPlanOrProfile }
      : rawPlanOrProfile ?? null;
  const lifecycle = evaluatePlanLifecycle(profileInput);
  return resolvePlanEntitlements(lifecycle.effectivePlan, catalog);
}

/** React hook returning live plan entitlements synced with Supabase `plan_catalog`. */
export function usePlanCatalog() {
  return useSWR('public-plan-catalog', fetchPublicPlans, {
    fallbackData: DEFAULT_PLAN_CATALOG,
    ...swrOptionsFor('plans'),
  });
}

export function usePlanEntitlements(
  rawPlanOrProfile?: string | PlanLifecycleProfileInput | null,
): {
  entitlements: PlanEntitlements;
  lifecycle: PlanLifecycleSnapshot;
  catalog: PlanCatalogEntry[];
  isLoading: boolean;
} {
  const { data: catalog = DEFAULT_PLAN_CATALOG, isLoading } = usePlanCatalog();
  const profileInput: PlanLifecycleProfileInput | null =
    typeof rawPlanOrProfile === 'string'
      ? { plan: rawPlanOrProfile }
      : rawPlanOrProfile ?? null;
  const lifecycle = evaluatePlanLifecycle(profileInput);
  const entitlements = resolvePlanEntitlements(lifecycle.effectivePlan, catalog);
  return { entitlements, lifecycle, catalog, isLoading };
}
