import useSWR, { mutate as globalMutate } from 'swr';
import { supabase, isSupabaseConfigured } from './supabase';
import { swrOptionsFor } from './cacheConfig';
import { fetchFromPublicEdgeCache } from './publicEdgeCache';

export type FeatureFlagKey =
  | 'booking_queue'
  | 'storefront_orders'
  | 'custom_domains'
  | 'feedback_board'
  | 'ai_needle';

export type FeatureFlagsMap = Record<FeatureFlagKey, boolean>;

export const DEFAULT_FEATURE_FLAGS: FeatureFlagsMap = {
  booking_queue: true,
  storefront_orders: true,
  custom_domains: true,
  feedback_board: true,
  ai_needle: true,
};

export const FEATURE_FLAG_LABELS: Record<FeatureFlagKey, { title: string; description: string }> = {
  booking_queue: {
    title: 'Booking & Live Queue',
    description: 'Customer queue check-in and salon/service waitlists.',
  },
  storefront_orders: {
    title: 'Storefront Orders',
    description: 'Public product/menu order submission forms.',
  },
  custom_domains: {
    title: 'Custom Domains',
    description: 'Connecting and serving custom merchant domains.',
  },
  feedback_board: {
    title: 'Public Feedback Board',
    description: 'Public feature requests and community upvoting.',
  },
  ai_needle: {
    title: 'AI Needle Assistant',
    description: 'In-app AI assistant chats and suggestions.',
  },
};

export async function fetchFeatureFlags(): Promise<FeatureFlagsMap> {
  if (!isSupabaseConfigured || !supabase) return DEFAULT_FEATURE_FLAGS;
  try {
    const edgeRows = await fetchFromPublicEdgeCache<{ feature_flags?: unknown }[]>('settings');
    if (Array.isArray(edgeRows) && edgeRows.length > 0 && edgeRows[0]?.feature_flags && typeof edgeRows[0].feature_flags === 'object') {
      return {
        ...DEFAULT_FEATURE_FLAGS,
        ...(edgeRows[0].feature_flags as Partial<FeatureFlagsMap>),
      };
    }
    const { data, error } = await supabase
      .from('system_settings')
      .select('feature_flags')
      .eq('id', 'global')
      .maybeSingle();
    if (error || !data?.feature_flags || typeof data.feature_flags !== 'object') {
      return DEFAULT_FEATURE_FLAGS;
    }
    return {
      ...DEFAULT_FEATURE_FLAGS,
      ...(data.feature_flags as Partial<FeatureFlagsMap>),
    };
  } catch {
    return DEFAULT_FEATURE_FLAGS;
  }
}

export async function saveFeatureFlags(flags: FeatureFlagsMap): Promise<FeatureFlagsMap> {
  if (!isSupabaseConfigured || !supabase) return flags;
  const { error } = await supabase
    .from('system_settings')
    .update({
      feature_flags: flags,
      updated_at: new Date().toISOString(),
    })
    .eq('id', 'global');
  if (error) throw error;
  await globalMutate('system-feature-flags', flags, { revalidate: false });
  return flags;
}

export function useFeatureFlags(): {
  flags: FeatureFlagsMap;
  isLoading: boolean;
  mutate: () => Promise<FeatureFlagsMap | undefined>;
} {
  const { data, isLoading, mutate } = useSWR('system-feature-flags', fetchFeatureFlags, {
    ...swrOptionsFor('settings'),
    fallbackData: DEFAULT_FEATURE_FLAGS,
  });
  return {
    flags: data ?? DEFAULT_FEATURE_FLAGS,
    isLoading,
    mutate,
  };
}

export function useFeatureFlag(key: FeatureFlagKey): boolean {
  const { flags } = useFeatureFlags();
  return flags[key] ?? true;
}
