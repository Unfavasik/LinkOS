import { normalizePublicSlug, isValidPublicSlug } from './siteConfig';
import type { Product, Profile } from '../types';

export interface PublicWebsiteRecord {
  id: string;
  owner_id: string;
  template_id: string;
  name: string;
  slug: string;
  status: 'draft' | 'live';
  is_suspended?: boolean;
  suspended_at?: string | null;
  content: Profile;
  created_at: string;
  updated_at: string;
}

export type ResolvedPublicSlugResult =
  | { kind: 'website'; website: PublicWebsiteRecord }
  | { kind: 'profile'; profile: Profile }
  | { kind: 'suspended'; slug: string };

export type ResolvedCustomDomainResult =
  | { kind: 'website'; website: PublicWebsiteRecord }
  | { kind: 'suspended'; domain: string };

export const normalizeWebsiteStatus = (status: unknown): 'draft' | 'live' =>
  status === 'live' ? 'live' : 'draft';

export function parsePublicWebsiteRow(row: Record<string, unknown>): PublicWebsiteRecord {
  return {
    id: (row.id as string) || '',
    owner_id: (row.owner_id as string) || '',
    template_id: (row.template_id as string) || '',
    name: (row.name as string) || 'My Website',
    slug: (row.slug as string) || '',
    status: normalizeWebsiteStatus(row.status),
    is_suspended: Boolean(row.is_suspended),
    suspended_at: (row.suspended_at as string | null | undefined) ?? null,
    content: ((row.content ?? {}) as Profile),
    created_at: (row.created_at as string) || '',
    updated_at: (row.updated_at as string) || '',
  };
}

export function parseResolvedPublicSlugPayload(
  data: unknown,
  rawSlug: string,
): ResolvedPublicSlugResult | null {
  const clean = normalizePublicSlug(rawSlug);
  if (!isValidPublicSlug(clean) || !data || typeof data !== 'object') {
    return null;
  }
  const payload = data as { kind?: unknown; data?: unknown };
  if (payload.kind === 'website' && payload.data && typeof payload.data === 'object') {
    return {
      kind: 'website',
      website: parsePublicWebsiteRow(payload.data as Record<string, unknown>),
    };
  }
  if (payload.kind === 'profile' && payload.data && typeof payload.data === 'object') {
    return {
      kind: 'profile',
      profile: payload.data as Profile,
    };
  }
  if (payload.kind === 'suspended') {
    return { kind: 'suspended', slug: clean };
  }
  return null;
}

export function parseResolvedCustomDomainPayload(
  data: unknown,
  rawHost: string,
): ResolvedCustomDomainResult | null {
  const cleanHost = (rawHost || '').trim().toLowerCase().replace(/:\d+$/, '');
  if (!cleanHost || !data || typeof data !== 'object') {
    return null;
  }
  const payload = data as { kind?: unknown; data?: unknown };
  if (payload.kind === 'website' && payload.data && typeof payload.data === 'object') {
    return {
      kind: 'website',
      website: parsePublicWebsiteRow(payload.data as Record<string, unknown>),
    };
  }
  if (payload.kind === 'suspended') {
    return { kind: 'suspended', domain: cleanHost };
  }
  return null;
}

export function pickResolvedProducts(
  tableProducts: Product[] | null | undefined,
  snapshotProducts: unknown,
  ownerFallbackProducts?: Product[] | null | undefined,
): Product[] {
  if (Array.isArray(tableProducts) && tableProducts.length > 0) {
    return tableProducts;
  }
  if (Array.isArray(snapshotProducts) && snapshotProducts.length > 0) {
    return snapshotProducts as Product[];
  }
  if (Array.isArray(ownerFallbackProducts) && ownerFallbackProducts.length > 0) {
    return ownerFallbackProducts;
  }
  return [];
}
