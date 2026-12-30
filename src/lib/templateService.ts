import useSWR from 'swr';
import { supabase, isSupabaseConfigured } from './supabase';
import { swrOptionsFor } from './cacheConfig';
import { fetchFromPublicEdgeCache } from './publicEdgeCache';
import { PageTemplate, TEMPLATES } from '../data/templates';
import { Product, ServiceItem, ProfileTextColors, ProfileCustomTexts } from '../types';
import { buildTemplatePreviewData } from './templateDemoData';

export const PROMO_BADGES = ['Bestseller', 'New', 'Hot', 'Popular', 'Trending'] as const;
export type PromoBadge = (typeof PROMO_BADGES)[number];

export interface TemplateEditPermissions {
  allow_text_edit: boolean;
  allow_media_edit: boolean;
  allow_design_edit: boolean;
  allow_products_edit: boolean;
  allow_contact_edit: boolean;
  allow_cta_edit: boolean;
}

export const DEFAULT_TEMPLATE_PERMISSIONS: TemplateEditPermissions = {
  allow_text_edit: true,
  allow_media_edit: true,
  allow_design_edit: true,
  allow_products_edit: true,
  allow_contact_edit: true,
  allow_cta_edit: true,
};

export function resolveTemplatePermissions(
  override?: Pick<TemplateOverride, 'services'> | null,
): TemplateEditPermissions {
  const raw = override?.services?.permissions;
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_TEMPLATE_PERMISSIONS };
  return {
    allow_text_edit: raw.allow_text_edit !== false,
    allow_media_edit: raw.allow_media_edit !== false,
    allow_design_edit: raw.allow_design_edit !== false,
    allow_products_edit: raw.allow_products_edit !== false,
    allow_contact_edit: raw.allow_contact_edit !== false,
    allow_cta_edit: raw.allow_cta_edit !== false,
  };
}

/** Default services/tags/extras stored on a template row (jsonb `services` column). */
export interface TemplateServices {
  tags: string[];
  items: Product[];
  queue_services?: ServiceItem[];
  gallery?: string[];
  business_hours?: { days: string; hours: string }[];
  phone?: string;
  whatsapp?: string;
  email?: string;
  website?: string;
  address?: string;
  city?: string;
  state?: string;
  instagram?: string;
  bio?: string;
  theme_mode?: 'light' | 'dark';
  text_colors?: ProfileTextColors;
  custom_texts?: ProfileCustomTexts;
  sort_order?: number;
  permissions?: TemplateEditPermissions;
  auto_sync_websites?: boolean;
}

/**
 * Admin-editable template overrides stored in the Supabase `templates` table.
 * The local `src/data/templates.ts` stays the base; whatever the admin saves
 * here is merged on top so template previews reflect admin updates instantly.
 * Pages a user has already published keep their own copied values, so they
 * are never affected by later template edits.
 */
export interface TemplateOverride {
  id: string;
  name?: string | null;
  description?: string | null;
  category?: string | null;
  theme?: string | null;
  accent_color?: string | null;
  button_style?: string | null;
  font_family?: string | null;
  layout?: string | null;
  services?: TemplateServices | null;
  cover_url?: string | null;
  preview_url?: string | null;
  popularity?: number | null;
  is_pro?: boolean | null;
  is_active?: boolean | null;
  tags?: string[] | null;
}

const OVERRIDE_COLS = 'id, name, description, category, theme, accent_color, button_style, font_family, layout, services, cover_url, preview_url, popularity, is_pro, is_active, tags';

/** The database row is an override layer; older rows may only contain an id. */
export function normalizeTemplateOverride(local: PageTemplate, override?: TemplateOverride): TemplateOverride | undefined {
  if (!override) return undefined;
  return {
    ...override,
    name: override.name || local.name,
    description: override.description || local.description,
    category: override.category || local.category,
    theme: override.theme || local.theme,
    accent_color: override.accent_color || local.accent_color,
    button_style: override.button_style || local.button_style,
    font_family: override.font_family || local.font_family,
    layout: override.layout || local.layout,
    popularity: override.popularity ?? local.popularity,
    is_pro: override.is_pro ?? local.is_pro,
    tags: Array.isArray(override.tags) ? override.tags : local.tags,
  };
}

export async function fetchTemplateOverrides(): Promise<Record<string, TemplateOverride>> {
  if (!isSupabaseConfigured || !supabase) return {};
  const edgeRows = await fetchFromPublicEdgeCache<TemplateOverride[]>('templates');
  if (Array.isArray(edgeRows)) {
    const map: Record<string, TemplateOverride> = {};
    for (const row of edgeRows) map[row.id] = row;
    return map;
  }
  const { data, error } = await supabase.from('templates').select(OVERRIDE_COLS);
  if (error) {
    console.log('[v0] template overrides fetch failed:', error.message);
    return {};
  }
  const map: Record<string, TemplateOverride> = {};
  for (const row of (data ?? []) as TemplateOverride[]) map[row.id] = row;
  return map;
}

export function useTemplateOverrides() {
  return useSWR('template-overrides', fetchTemplateOverrides, swrOptionsFor('templates'));
}

/** Merge an admin override row on top of the local base template. */
export function mergeTemplate(local: PageTemplate, o?: TemplateOverride): PageTemplate {
  const override = normalizeTemplateOverride(local, o);
  if (!override) return local;
  const queueServices = Array.isArray(override.services?.queue_services) && override.services!.queue_services.length > 0
    ? override.services!.queue_services
    : local.services;
  return {
    ...local,
    name: override.name as string,
    description: override.description as string,
    category: override.category as PageTemplate['category'],
    theme: override.theme as PageTemplate['theme'],
    accent_color: override.accent_color as string,
    button_style: override.button_style as PageTemplate['button_style'],
    font_family: override.font_family as PageTemplate['font_family'],
    layout: override.layout as PageTemplate['layout'],
    popularity: override.popularity as number,
    is_pro: override.is_pro as boolean,
    cover_url: override.cover_url || local.cover_url,
    preview_url: override.preview_url || local.preview_url,
    tags: override.tags as string[],
    services: queueServices,
  };
}

/** Promotional badge set by admin (Bestseller / New / Hot / Popular / Trending). */
export function templatePromoBadge(t: { tags?: string[] | null }): PromoBadge | null {
  const found = (t.tags ?? []).find((x): x is PromoBadge =>
    (PROMO_BADGES as readonly string[]).includes(x),
  );
  return found ?? null;
}

/** Replace the promotional badge inside a template's tags array while preserving other tags. */
export function withPromoBadge(tags: string[] | null | undefined, badge: string | null): string[] {
  const cleaned = (tags ?? []).filter(
    (x) => !(PROMO_BADGES as readonly string[]).includes(x) && x !== 'Pro',
  );
  return badge ? [badge, ...cleaned] : cleaned;
}

/** Admin-set badge (Bestseller / New / Hot / Popular / Trending / Premium). */
export function templateBadge(t: { tags?: string[] | null; is_pro?: boolean | null }): string | null {
  const promo = templatePromoBadge(t);
  if (promo) return promo;
  return isProTemplate(t) ? 'Premium' : null;
}

/** Whether using this template requires a premium plan. */
export function isProTemplate(t: { tags?: string[] | null; is_pro?: boolean | null }): boolean {
  if (t.is_pro === false) return false;
  return t.is_pro === true || (t.tags ?? []).includes('Pro');
}

/** Read numeric display position set by admin (1 = top). */
export function getTemplateSortOrder(
  t: { id: string; services?: TemplateServices | null },
  overrides?: Record<string, TemplateOverride>,
): number | null {
  const fromOverride = overrides?.[t.id]?.services?.sort_order;
  if (typeof fromOverride === 'number' && Number.isFinite(fromOverride)) return fromOverride;
  const fromRow = t.services?.sort_order;
  if (typeof fromRow === 'number' && Number.isFinite(fromRow)) return fromRow;
  return null;
}

/** Sort templates by admin display order (ascending), falling back to popularity (descending) then original index. */
export function sortTemplatesByAdminOrder<
  T extends { id: string; popularity?: number | null; services?: unknown },
>(list: T[], overrides?: Record<string, TemplateOverride>): T[] {
  return list
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const aSvc =
        a.item.services && !Array.isArray(a.item.services)
          ? (a.item.services as TemplateServices)
          : null;
      const bSvc =
        b.item.services && !Array.isArray(b.item.services)
          ? (b.item.services as TemplateServices)
          : null;
      const oa = getTemplateSortOrder({ id: a.item.id, services: aSvc }, overrides);
      const ob = getTemplateSortOrder({ id: b.item.id, services: bSvc }, overrides);
      if (oa !== null && ob !== null && oa !== ob) return oa - ob;
      if (oa !== null && ob === null) return -1;
      if (oa === null && ob !== null) return 1;
      const pa = a.item.popularity ?? 0;
      const pb = b.item.popularity ?? 0;
      if (pa !== pb) return pb - pa;
      return a.index - b.index;
    })
    .map((entry) => entry.item);
}

/** Persist the exact admin display order (1 = top) into each template row's services.sort_order in Supabase. */
export async function saveTemplatesOrder(
  ordered: Array<{ id: string; services?: TemplateServices | null }>,
): Promise<{ error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { error: 'Service is temporarily unavailable.' };
  const now = new Date().toISOString();
  const results = await Promise.all(
    ordered.map((row, idx) => {
      const prev = row.services && typeof row.services === 'object' ? row.services : { tags: [], items: [] };
      const nextServices: TemplateServices = {
        ...prev,
        tags: Array.isArray(prev.tags) ? prev.tags : [],
        items: Array.isArray(prev.items) ? prev.items : [],
        sort_order: idx + 1,
      };
      return supabase!
        .from('templates')
        .update({ services: nextServices, updated_at: now })
        .eq('id', row.id);
    }),
  );
  const firstErr = results.find((r) => r.error)?.error;
  return firstErr ? { error: firstErr.message } : {};
}

/** Upsert editable fields of a template from the admin panel so both new and existing templates persist in Supabase. */
export async function updateTemplate(
  id: string,
  patch: Partial<Pick<TemplateOverride, 'name' | 'description' | 'category' | 'theme' | 'accent_color' | 'button_style' | 'font_family' | 'layout' | 'services' | 'cover_url' | 'preview_url' | 'popularity' | 'is_pro' | 'is_active' | 'tags'>>
): Promise<{ error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { error: 'Service is temporarily unavailable.' };
  const base = TEMPLATES.find((t) => t.id === id);
  const row = {
    id,
    name: patch.name ?? base?.name ?? id,
    description: patch.description ?? base?.description ?? null,
    category: patch.category ?? base?.category ?? null,
    theme: patch.theme ?? base?.theme ?? 'neutral',
    accent_color: patch.accent_color ?? base?.accent_color ?? '#007AFF',
    button_style: patch.button_style ?? base?.button_style ?? 'rounded',
    font_family: patch.font_family ?? base?.font_family ?? 'inter',
    layout: patch.layout ?? base?.layout ?? 'classic',
    popularity: patch.popularity ?? base?.popularity ?? 100,
    is_pro: patch.is_pro ?? base?.is_pro ?? false,
    is_active: patch.is_active ?? true,
    tags: patch.tags ?? base?.tags ?? [],
    ...patch,
    updated_at: new Date().toISOString(),
  };
  const { error } = await supabase
    .from('templates')
    .upsert(row, { onConflict: 'id' });
  return error ? { error: error.message } : {};
}

/** Ensure any newly added catalog templates (such as salon-pro) exist in Supabase `templates`. */
export async function syncBaseTemplatesToSupabase(existingIds: string[]): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  const existing = new Set(existingIds);
  const missing = TEMPLATES.filter((t) => !existing.has(t.id));
  if (missing.length === 0) return false;

  const now = new Date().toISOString();
  const rows = missing.map((t) => {
    const preview = buildTemplatePreviewData(t);
    const items = preview.products.map((item, idx) => ({
      ...item,
      id: `${t.id}_item_${idx + 1}`,
      profile_id: `tpl_${t.id}`,
      sort_order: idx + 1,
      created_at: now,
      updated_at: now,
    }));

    return {
      id: t.id,
      name: t.name,
      description: t.description,
      category: t.category,
      theme: t.theme,
      accent_color: t.accent_color,
      button_style: t.button_style,
      font_family: t.font_family,
      layout: t.layout,
      cover_url: t.cover_url ?? preview.profile.cover_url ?? null,
      preview_url: t.preview_url ?? preview.profile.logo_url ?? null,
      popularity: t.popularity,
      is_pro: t.is_pro,
      is_active: true,
      tags: t.tags,
      services: {
        tags: preview.profile.service_tags ?? [],
        items,
        ...(t.services?.length ? { queue_services: t.services } : {}),
        gallery: preview.profile.gallery ?? [],
        business_hours: preview.profile.business_hours ?? [],
        bio: preview.profile.bio,
        phone: preview.profile.phone,
        whatsapp: preview.profile.whatsapp,
        email: preview.profile.email,
        address: preview.profile.address,
        city: preview.profile.city,
        state: preview.profile.state,
        instagram: preview.profile.instagram,
      },
      created_at: now,
      updated_at: now,
    };
  });

  const { error } = await supabase.from('templates').upsert(rows, { onConflict: 'id' });
  if (error) {
    console.log('[v0] syncBaseTemplatesToSupabase skipped:', error.message);
    return false;
  }
  return true;
}

/**
 * Propagate admin template improvements (design, layout, headings, and optional
 * cover media) to all user websites built from `templateId` without overwriting
 * merchant-owned business names, contacts, or products.
 */
export async function syncTemplateToWebsites(
  templateId: string,
  options: {
    syncDesign?: boolean;
    syncHeadings?: boolean;
    syncMedia?: boolean;
  } = {},
): Promise<{ updatedCount: number; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { updatedCount: 0, error: 'Service is temporarily unavailable.' };
  }
  const { data, error } = await supabase.rpc('admin_sync_template_to_websites', {
    p_template_id: templateId,
    p_sync_design: options.syncDesign ?? true,
    p_sync_headings: options.syncHeadings ?? true,
    p_sync_media: options.syncMedia ?? false,
  });
  if (error) {
    return { updatedCount: 0, error: error.message };
  }
  return { updatedCount: typeof data === 'number' ? data : Number(data) || 0 };
}

