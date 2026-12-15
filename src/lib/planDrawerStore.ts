import type { PlanCatalogEntry } from './plans';
import type { PlanFeatureKey } from './planLimits';
import type { PlanTier } from '../types';

export type PaidPlanTier = 'starter' | 'pro';
export type BillingCycle = 'monthly' | 'yearly';

export interface PlanDrawerPayload {
  /** Headline shown at the top of the drawer */
  title?: string;
  /** Short explanation of why this feature or limit needs an upgrade */
  description?: string;
  /** Minimum plan required to unlock this feature */
  requiredPlan?: PaidPlanTier;
  /** User's current active plan tier */
  currentPlan?: PlanTier;
  /** Optional highlights of what upgrading unlocks */
  highlights?: string[];
  /** Optional feature key for consistent copy + requirement checks */
  featureKey?: PlanFeatureKey;
  /** Optional template context when triggered from a locked Premium template */
  templateName?: string;
  templateId?: string;
  /** Optional source tag for debugging/analytics */
  source?: string;
}

export interface PlanDrawerState {
  isOpen: boolean;
  payload: PlanDrawerPayload | null;
  selectedPlan: PaidPlanTier;
  billingCycle: BillingCycle;
}

export interface DrawerPlanPricing {
  displayPrice: number;
  listPrice: number;
  discountPercent: number;
  savingsAmount: number;
  periodLabel: '/ month' | '/ year';
}

export interface FeatureLockPreset {
  title: string;
  description: string;
  requiredPlan: PaidPlanTier;
  highlights: string[];
}

function normalizeTier(raw?: string | null): PlanTier {
  const clean = (raw || '').trim().toLowerCase();
  if (clean === 'pro' || clean === 'business' || clean === 'enterprise') return 'pro';
  if (clean === 'starter' || clean === 'plus') return 'starter';
  return 'free';
}

const DEFAULT_FEATURE_REQUIRED_TIER: Record<PlanFeatureKey, PaidPlanTier> = {
  premium_templates: 'starter',
  remove_branding: 'starter',
  custom_domain: 'starter',
  external_domain: 'pro',
  contact_location: 'starter',
  photo_gallery: 'starter',
  basic_analytics: 'starter',
  advanced_customization: 'pro',
  booking_whatsapp: 'pro',
  discounts_offers: 'pro',
  customer_reviews: 'pro',
  social_links: 'pro',
  priority_support: 'pro',
};

const FEATURE_PATTERNS: Partial<Record<PlanFeatureKey, string[]>> = {
  premium_templates: ['premium template'],
  remove_branding: ['remove linkos branding', 'remove branding'],
  custom_domain: ['custom domain', 'custom page address'],
  contact_location: ['contact & location', 'contact and location'],
  photo_gallery: ['photo gallery', 'gallery'],
  basic_analytics: ['analytics'],
  advanced_customization: ['advanced customization'],
  booking_whatsapp: ['online booking', 'whatsapp cta'],
  discounts_offers: ['discounts & offers', 'discount', 'offer'],
  customer_reviews: ['customer review', 'reviews'],
  social_links: ['social media'],
  priority_support: ['priority support'],
};

function resolveRequiredTierFromCatalog(
  featureKey: PlanFeatureKey,
  catalog?: PlanCatalogEntry[],
): PaidPlanTier {
  if (featureKey === 'external_domain') return 'pro';
  if (!catalog || catalog.length === 0) return DEFAULT_FEATURE_REQUIRED_TIER[featureKey];
  const patterns = FEATURE_PATTERNS[featureKey];
  if (!patterns) return DEFAULT_FEATURE_REQUIRED_TIER[featureKey];

  const starter = catalog.find((p) => p.id === 'starter');
  if (starter) {
    const starterFeatures = (starter.features || []).map((f) => f.trim().toLowerCase());
    if (starterFeatures.some((f) => patterns.some((p) => f.includes(p)))) {
      return 'starter';
    }
  }
  return 'pro';
}

export function resolveDefaultDrawerPlan(
  currentPlan?: PlanTier | null,
  requiredPlan?: PaidPlanTier | null,
): PaidPlanTier {
  const normalizedCurrent = normalizeTier(currentPlan);
  if (normalizedCurrent === 'starter') return 'pro';
  if (requiredPlan === 'starter' || requiredPlan === 'pro') return requiredPlan;
  return 'pro';
}

export function isPlanSufficient(selected: PaidPlanTier, required?: PaidPlanTier): boolean {
  if (!required || required === 'starter') return true;
  return selected === 'pro';
}

export function computeDrawerPlanPrice(
  plan: Pick<PlanCatalogEntry, 'monthly_price' | 'monthly_discount_percent' | 'yearly_price' | 'discount_percent'>,
  cycle: BillingCycle,
): DrawerPlanPricing {
  if (cycle === 'yearly') {
    const listPrice = plan.monthly_price * 12;
    const displayPrice = plan.yearly_price;
    const savingsAmount = Math.max(0, listPrice - displayPrice);
    return {
      displayPrice,
      listPrice,
      discountPercent: plan.discount_percent || 0,
      savingsAmount,
      periodLabel: '/ year',
    };
  }

  const listPrice = plan.monthly_price;
  const discountPercent = plan.monthly_discount_percent || 0;
  const displayPrice =
    discountPercent > 0
      ? Math.round(plan.monthly_price * (1 - discountPercent / 100))
      : plan.monthly_price;
  const savingsAmount = Math.max(0, listPrice - displayPrice);

  return {
    displayPrice,
    listPrice,
    discountPercent,
    savingsAmount,
    periodLabel: '/ month',
  };
}

export function getFeatureLockPreset(
  featureKey: PlanFeatureKey,
  catalog?: PlanCatalogEntry[],
): FeatureLockPreset {
  const requiredPaid = resolveRequiredTierFromCatalog(featureKey, catalog);

  switch (featureKey) {
    case 'premium_templates':
      return {
        title: 'Unlock Premium Templates',
        description: 'Access all industry-crafted premium storefront designs and publish right away.',
        requiredPlan: requiredPaid,
        highlights: ['All Premium Templates', 'Instant One-Click Setup', 'Up to 3–5 Websites'],
      };
    case 'remove_branding':
      return {
        title: 'Hide Linkos Branding',
        description: 'Remove “Powered by Linkos” from your website footer for a clean white-label storefront.',
        requiredPlan: requiredPaid,
        highlights: ['White-Label Footer', 'Clean Brand Identity', 'Toggle Anytime'],
      };
    case 'custom_domain':
      return {
        title: 'Customize Your Page URL',
        description: 'Claim and customize your memorable business page handle anytime.',
        requiredPlan: requiredPaid,
        highlights: ['Custom /yourname Handle', 'Instant Live Update', 'QR Code Sync'],
      };
    case 'external_domain':
      return {
        title: 'Connect a Custom Domain',
        description: 'Point your own .com, .in, or .store domain with automatic SSL certificates.',
        requiredPlan: 'pro',
        highlights: ['Custom .com / .in / .store', 'Automatic HTTPS SSL', 'Fast Edge DNS'],
      };
    case 'contact_location':
      return {
        title: 'Unlock Location, Maps & Hours',
        description: 'Show your shop address, embedded Google Maps directions, and opening hours.',
        requiredPlan: requiredPaid,
        highlights: ['Google Maps Embed', 'One-Tap Directions', 'Business Hours Schedule'],
      };
    case 'photo_gallery':
      return {
        title: 'Unlock Business Photo Gallery',
        description: 'Showcase up to 20 high-resolution photos of your store, menu, or portfolio.',
        requiredPlan: requiredPaid,
        highlights: ['Up to 20 Photos', 'Fast Lightbox Preview', 'Instant Reordering'],
      };
    case 'basic_analytics':
      return {
        title: 'Unlock Traffic & Lead Analytics',
        description: 'Track page views, unique visitors, QR scans, calls, and WhatsApp clicks in real time.',
        requiredPlan: requiredPaid,
        highlights: ['Page Views & Visitors', 'QR Scan Tracking', 'Channel Conversion Breakdown'],
      };
    case 'advanced_customization':
      return {
        title: 'Unlock Advanced Design Controls',
        description: 'Customize light/dark mode, theme palettes, brand accent colors, fonts, and button styles.',
        requiredPlan: 'pro',
        highlights: ['Light & Dark Mode', 'Custom Brand Colors', 'Typography & Button Styles'],
      };
    case 'booking_whatsapp':
      return {
        title: 'Unlock Live Queue & WhatsApp Booking',
        description: 'Let customers join your live queue, book appointments, and message via custom WhatsApp CTAs.',
        requiredPlan: 'pro',
        highlights: ['Live Walk-In Queue Tokens', 'WhatsApp Booking CTAs', 'Estimated Wait Times'],
      };
    case 'discounts_offers':
      return {
        title: 'Unlock Discounts & Offer Pricing',
        description: 'Highlight special offer prices and automatic percentage-off badges on your products.',
        requiredPlan: 'pro',
        highlights: ['Offer Price Strikethrough', 'Auto % Off Badges', 'Boost Catalog Conversions'],
      };
    case 'customer_reviews':
      return {
        title: 'Unlock Customer Reviews',
        description: 'Display verified customer ratings and testimonials directly on your storefront.',
        requiredPlan: 'pro',
        highlights: ['Verified Star Ratings', 'Review Carousel', 'Instant Social Proof'],
      };
    case 'social_links':
      return {
        title: 'Unlock Social Media Links',
        description: 'Connect Instagram, Facebook, YouTube, and custom social profiles on your page.',
        requiredPlan: 'pro',
        highlights: ['Instagram, Facebook & YouTube', 'Custom Social Profiles', 'One-Tap Follow'],
      };
    case 'priority_support':
      return {
        title: 'Unlock Priority Support',
        description: 'Get faster responses and dedicated setup help from the Linkos support team.',
        requiredPlan: 'pro',
        highlights: ['Priority Ticket Queue', 'Dedicated Setup Help', 'All Pro Features Included'],
      };
  }
}

export function createPlanDrawerStore() {
  let state: PlanDrawerState = {
    isOpen: false,
    payload: null,
    selectedPlan: 'pro',
    billingCycle: 'monthly',
  };

  const listeners = new Set<() => void>();
  const emit = () => {
    for (const listener of listeners) listener();
  };

  const open = (payload: PlanDrawerPayload = {}) => {
    const selectedPlan = resolveDefaultDrawerPlan(payload.currentPlan, payload.requiredPlan);
    state = {
      ...state,
      isOpen: true,
      payload,
      selectedPlan,
    };
    emit();
  };

  const openForFeature = (
    featureKey: PlanFeatureKey,
    options: Omit<PlanDrawerPayload, 'featureKey'> = {},
    catalog?: PlanCatalogEntry[],
  ) => {
    const preset = getFeatureLockPreset(featureKey, catalog);
    open({
      title: options.title || preset.title,
      description: options.description || preset.description,
      requiredPlan: options.requiredPlan || preset.requiredPlan,
      highlights: options.highlights || preset.highlights,
      currentPlan: options.currentPlan,
      templateName: options.templateName,
      templateId: options.templateId,
      source: options.source,
      featureKey,
    });
  };

  const close = () => {
    if (!state.isOpen) return;
    state = {
      ...state,
      isOpen: false,
    };
    emit();
  };

  const selectPlan = (plan: PaidPlanTier) => {
    if (state.selectedPlan === plan) return;
    state = {
      ...state,
      selectedPlan: plan,
    };
    emit();
  };

  const setBillingCycle = (cycle: BillingCycle) => {
    if (state.billingCycle === cycle) return;
    state = {
      ...state,
      billingCycle: cycle,
    };
    emit();
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  const getSnapshot = () => state;

  return {
    open,
    openForFeature,
    close,
    selectPlan,
    setBillingCycle,
    subscribe,
    getSnapshot,
  };
}

export const planDrawer = createPlanDrawerStore();
