import { supabase } from './supabase';
import { fetchFromPublicEdgeCache } from './publicEdgeCache';

export interface PlanCatalogEntry {
  id: 'free' | 'starter' | 'pro';
  name: string;
  tagline: string;
  monthly_price: number;
  monthly_discount_percent: number;
  yearly_price: number;
  discount_percent: number;
  website_limit: number | null;
  product_limit: number | null;
  features: string[];
  is_active: boolean;
  sort_order: number;
  updated_at?: string;
}

export const DEFAULT_PLAN_CATALOG: PlanCatalogEntry[] = [
  {
    id: 'free', name: 'Free', tagline: 'Get started with the basics',
    monthly_price: 0, monthly_discount_percent: 0, yearly_price: 0, discount_percent: 0,
    website_limit: 1, product_limit: 5,
    features: ['Linkos branding', 'Basic templates', 'Up to 5 products/services', 'Standard support'],
    is_active: true, sort_order: 0,
  },
  {
    id: 'starter', name: 'Starter', tagline: 'For small businesses',
    monthly_price: 299, monthly_discount_percent: 0, yearly_price: 2870, discount_percent: 20,
    website_limit: 3, product_limit: null,
    features: ['Custom domain (/yourname)', 'Remove Linkos branding', 'Contact & location', 'Photo gallery', 'Basic analytics', 'Premium templates'],
    is_active: true, sort_order: 1,
  },
  {
    id: 'pro', name: 'Pro', tagline: 'For growing businesses',
    monthly_price: 599, monthly_discount_percent: 0, yearly_price: 5750, discount_percent: 20,
    website_limit: 5, product_limit: null,
    features: ['Everything in Starter', 'Advanced customization', 'Online booking / WhatsApp CTAs', 'Discounts & offers', 'Customer reviews', 'Social media links', 'Priority support'],
    is_active: true, sort_order: 2,
  },
];

export async function fetchPublicPlans(): Promise<PlanCatalogEntry[]> {
  const edgeRows = await fetchFromPublicEdgeCache<Array<Record<string, unknown>>>('plans');
  if (Array.isArray(edgeRows) && edgeRows.length > 0) {
    return edgeRows.map((row) => ({
      id: String(row.slug ?? row.id ?? 'free') as PlanCatalogEntry['id'],
      name: String(row.name ?? 'Free'),
      tagline: String(row.description ?? row.tagline ?? ''),
      monthly_price: Number(row.monthly_price ?? 0),
      monthly_discount_percent: Number(row.monthly_discount_percent ?? 0),
      yearly_price: Number(row.yearly_price ?? 0),
      discount_percent: Number(row.discount_percent ?? 0),
      website_limit: row.website_limit == null ? null : Number(row.website_limit),
      product_limit: row.product_limit == null ? null : Number(row.product_limit),
      features: Array.isArray(row.features) ? (row.features as string[]) : [],
      is_active: row.is_active !== false,
      sort_order: Number(row.sort_order ?? 0),
    }));
  }
  if (!supabase) return DEFAULT_PLAN_CATALOG.filter((plan) => plan.is_active);
  const { data, error } = await supabase
    .from('plan_catalog')
    .select('id:slug, name, tagline:description, monthly_price, monthly_discount_percent, yearly_price, discount_percent, website_limit, product_limit, features, is_active, sort_order')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });
  if (error || !data?.length) return DEFAULT_PLAN_CATALOG.filter((plan) => plan.is_active);
  return data as PlanCatalogEntry[];
}

export async function fetchAllPlans(): Promise<PlanCatalogEntry[]> {
  if (!supabase) return DEFAULT_PLAN_CATALOG;
  const { data, error } = await supabase
    .from('plan_catalog')
    .select('id:slug, name, tagline:description, monthly_price, monthly_discount_percent, yearly_price, discount_percent, website_limit, product_limit, features, is_active, sort_order, updated_at')
    .order('sort_order', { ascending: true });
  if (error || !data?.length) return DEFAULT_PLAN_CATALOG;
  return data as PlanCatalogEntry[];
}
