import type { Customer, Order } from '../types';

export interface OwnedWebsiteRef {
  id: string;
  name?: string;
  slug?: string;
}

export interface OrderSourceInfo {
  kind: 'website' | 'profile';
  label: string;
  slug?: string;
}

export interface StorefrontSubmissionProfile {
  id?: string | null;
  owner_profile_id?: string | null;
}

export interface WebsiteInquiryInput {
  id: string;
  name: string;
  phone: string;
  message: string;
  createdAt: string;
}

/**
 * Keep public submissions scoped to the rendered storefront while retaining
 * the account profile ID for owner-only customer records.
 */
export function resolveStorefrontSubmissionTargets(profile: StorefrontSubmissionProfile): {
  orderTargetId: string;
  ownerProfileId: string;
} {
  const storefrontId = profile.id?.trim() || profile.owner_profile_id?.trim() || '';
  const ownerProfileId = profile.owner_profile_id?.trim() || storefrontId;
  return { orderTargetId: storefrontId, ownerProfileId };
}

/** Build a dashboard-visible order row for the universal website contact form. */
export function buildWebsiteInquiryOrder(
  profile: StorefrontSubmissionProfile,
  inquiry: WebsiteInquiryInput,
): Order | null {
  const { orderTargetId } = resolveStorefrontSubmissionTargets(profile);
  if (!orderTargetId) return null;
  return {
    id: inquiry.id,
    profile_id: orderTargetId,
    customer_name: inquiry.name.trim(),
    customer_phone: inquiry.phone.trim(),
    product_name: 'Website contact inquiry',
    quantity: 1,
    total_amount: 0,
    notes: inquiry.message.trim(),
    status: 'pending',
    created_at: inquiry.createdAt,
  };
}

/**
 * Collect unique non-empty owner target IDs across the user's primary profile
 * and every owned website (`websites.id`), preserving order.
 */
export function collectOwnedTargetIds(
  profileId: string | null | undefined,
  websites: ReadonlyArray<Pick<OwnedWebsiteRef, 'id'>> = [],
): string[] {
  const seen = new Set<string>();
  const ids: string[] = [];

  const push = (raw: string | null | undefined) => {
    const clean = typeof raw === 'string' ? raw.trim() : '';
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    ids.push(clean);
  };

  push(profileId);
  for (const site of websites) {
    push(site?.id);
  }
  return ids;
}

/**
 * Build primary and schema-safe fallback payloads for `public.orders` inserts.
 * The fallback omits optional migration-added columns (`quantity`,
 * `customer_photo`, `token`, `total`) so older database schemas never drop an
 * incoming storefront order.
 */
export function buildOrderInsertCandidates(order: Order): {
  fullPayload: Record<string, unknown>;
  fallbackPayload: Record<string, unknown>;
} {
  const base: Record<string, unknown> = {
    id: order.id,
    profile_id: order.profile_id,
    customer_id: order.customer_id ?? null,
    customer_name: order.customer_name,
    customer_phone: order.customer_phone ?? '',
    product_name: order.product_name ?? 'Order',
    total_amount: order.total_amount ?? order.total ?? 0,
    notes: order.notes ?? null,
    items: order.items ?? null,
    status: order.status || 'pending',
    created_at: order.created_at || new Date().toISOString(),
  };

  const fullPayload: Record<string, unknown> = {
    ...base,
    ...(typeof order.quantity === 'number' ? { quantity: order.quantity } : {}),
    ...(order.customer_photo ? { customer_photo: order.customer_photo } : {}),
    ...(typeof order.token === 'number' ? { token: order.token } : {}),
    ...(typeof order.total === 'number' ? { total: order.total } : {}),
  };

  return { fullPayload, fallbackPayload: base };
}

/**
 * Merge multiple order lists, deduplicate by `order.id`, and sort newest-first.
 */
export function dedupeSortOrdersDesc(orders: ReadonlyArray<Order>): Order[] {
  const byId = new Map<string, Order>();
  for (const order of orders) {
    if (!order?.id) continue;
    if (!byId.has(order.id)) {
      byId.set(order.id, order);
    }
  }
  return Array.from(byId.values()).sort((a, b) => {
    const ta = Date.parse(a.created_at || '') || 0;
    const tb = Date.parse(b.created_at || '') || 0;
    return tb - ta;
  });
}

/**
 * Identify whether an order was placed on a specific created website or the
 * user's legacy My Page profile.
 */
export function resolveOrderSourceInfo(
  orderProfileId: string | null | undefined,
  mainProfileId: string | null | undefined,
  websites: ReadonlyArray<OwnedWebsiteRef> = [],
): OrderSourceInfo {
  const matchedSite = websites.find((site) => site.id && site.id === orderProfileId);
  if (matchedSite) {
    return {
      kind: 'website',
      label: matchedSite.name?.trim() || (matchedSite.slug ? `/${matchedSite.slug}` : 'Website'),
      slug: matchedSite.slug?.trim() || undefined,
    };
  }
  if (mainProfileId && orderProfileId === mainProfileId) {
    return { kind: 'profile', label: 'My Page' };
  }
  return { kind: 'website', label: 'Storefront' };
}

function normalizePhoneKey(phone: string | null | undefined): string {
  const digits = (phone || '').replace(/[^0-9]/g, '');
  if (digits.length >= 6) return digits;
  return (phone || '').trim().toLowerCase();
}

/**
 * Public storefront visitors cannot insert directly into the owner-protected
 * `customers` table under RLS, so combine explicit `customers` rows with
 * unique contacts extracted from incoming `orders`.
 */
export function mergeCustomersWithOrders(
  customers: ReadonlyArray<Customer>,
  orders: ReadonlyArray<Order>,
): Customer[] {
  const byKey = new Map<string, Customer>();

  const keyFor = (name: string | undefined, phone: string | undefined, fallbackId: string) => {
    const phoneKey = normalizePhoneKey(phone);
    if (phoneKey) return `phone:${phoneKey}`;
    const nameKey = (name || '').trim().toLowerCase();
    if (nameKey) return `name:${nameKey}`;
    return `id:${fallbackId}`;
  };

  for (const customer of customers) {
    const key = keyFor(customer.name, customer.phone, customer.id);
    if (!byKey.has(key)) {
      byKey.set(key, { ...customer });
    }
  }

  for (const order of orders) {
    const name = (order.customer_name || '').trim();
    const phone = (order.customer_phone || '').trim();
    if (!name && !phone) continue;

    const key = keyFor(name, phone, order.id);
    const amount = Number(order.total_amount ?? order.total ?? 0) || 0;
    const existing = byKey.get(key);

    if (existing) {
      const existingLast = Date.parse(existing.last_order_at || '') || 0;
      const orderTs = Date.parse(order.created_at || '') || 0;
      const shouldUpdateLatest = orderTs > existingLast;
      // Only bump totals for derived entries (explicit `cust_` rows track totals separately unless missing)
      if (existing.id.startsWith('derived_')) {
        existing.total_orders = (existing.total_orders || 0) + 1;
        existing.total_spent = (existing.total_spent || 0) + amount;
      }
      if (shouldUpdateLatest) {
        existing.last_order_at = order.created_at;
      }
    } else {
      byKey.set(key, {
        id: `derived_${order.id}`,
        profile_id: order.profile_id,
        name: name || 'Customer',
        phone,
        email: '',
        notes: order.notes || order.product_name || '',
        total_orders: 1,
        total_spent: amount,
        last_order_at: order.created_at,
        created_at: order.created_at,
      });
    }
  }

  return Array.from(byKey.values()).sort((a, b) => {
    const ta = Date.parse(a.last_order_at || a.created_at || '') || 0;
    const tb = Date.parse(b.last_order_at || b.created_at || '') || 0;
    return tb - ta;
  });
}
