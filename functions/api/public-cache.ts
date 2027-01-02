/**
 * Cloudflare Pages Function: Edge-cached proxy for strictly public, non-personalized LinkOS data.
 * Never caches private user data, auth state, payments, or admin-only endpoints.
 * Includes:
 * - Strong SHA-256 ETag + If-None-Match (304 Not Modified)
 * - In-isolate singleflight coalescing to prevent cache stampedes on cold misses
 */

interface Env {
  VITE_SUPABASE_URL?: string;
  SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
  SUPABASE_ANON_KEY?: string;
}

const RESOURCE_TTL: Record<string, { sMaxAge: number; swr: number }> = {
  plans: { sMaxAge: 300, swr: 1800 },
  templates: { sMaxAge: 300, swr: 1800 },
  guides: { sMaxAge: 300, swr: 1800 },
  guide: { sMaxAge: 300, swr: 1800 },
  'about-team': { sMaxAge: 300, swr: 1800 },
  settings: { sMaxAge: 15, swr: 45 },
  'public-slug': { sMaxAge: 60, swr: 300 },
  'public-domain': { sMaxAge: 60, swr: 300 },
};

interface UpstreamCacheEntry {
  status: number;
  body: string;
  etag: string | null;
}

const inFlight = new Map<string, Promise<UpstreamCacheEntry>>();

function jsonError(message: string, status: number): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'private, no-store',
    },
  });
}

async function computeETag(text: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(text);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    const bytes = new Uint8Array(digest);
    let hex = '';
    for (let i = 0; i < 16; i += 1) {
      hex += bytes[i]!.toString(16).padStart(2, '0');
    }
    return `"${hex}"`;
  }
  return `"len-${text.length}"`;
}

function normalizeETag(tag: string | null): string {
  return (tag || '').trim().replace(/^W\//i, '');
}

async function fetchUpstreamSingleflight(
  key: string,
  upstreamUrl: string,
  method: 'GET' | 'POST',
  anonKey: string,
  body?: string,
): Promise<UpstreamCacheEntry> {
  const existing = inFlight.get(key);
  if (existing) return existing;

  const task = (async (): Promise<UpstreamCacheEntry> => {
    try {
      const upstreamRes = await fetch(upstreamUrl, {
        method,
        headers: {
          apikey: anonKey,
          'content-type': 'application/json',
          accept: 'application/json',
        },
        ...(body ? { body } : {}),
      });
      const text = await upstreamRes.text();
      const etag = upstreamRes.ok ? await computeETag(text) : null;
      return {
        status: upstreamRes.status,
        body: text,
        etag,
      };
    } finally {
      inFlight.delete(key);
    }
  })();

  inFlight.set(key, task);
  return task;
}

export const onRequestGet = async (context: { request: Request; env: Env }): Promise<Response> => {
  const { request, env } = context;

  // Never serve shared edge cache for authenticated requests
  if (request.headers.get('authorization')) {
    return jsonError('Authenticated requests cannot use shared edge cache.', 400);
  }

  const supabaseUrl = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const anonKey = (env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY || '').trim();
  if (!supabaseUrl || !anonKey) {
    return jsonError('Edge cache upstream is not configured.', 503);
  }

  const url = new URL(request.url);
  const resource = (url.searchParams.get('resource') || '').trim();
  const ttl = RESOURCE_TTL[resource];
  if (!ttl) {
    return jsonError('Unsupported public cache resource.', 400);
  }

  let upstreamUrl = '';
  let method: 'GET' | 'POST' = 'GET';
  let body: string | undefined;
  let flightKey = resource;

  if (resource === 'plans') {
    upstreamUrl = `${supabaseUrl}/rest/v1/plan_catalog?select=*&is_active=eq.true&order=sort_order.asc`;
  } else if (resource === 'templates') {
    upstreamUrl = `${supabaseUrl}/rest/v1/templates?select=id,name,description,category,theme,layout,hero,features,services,preview_image,is_published,tags`;
  } else if (resource === 'guides') {
    upstreamUrl = `${supabaseUrl}/rest/v1/guides?select=id,slug,title,subtitle,category,cover_image,read_time_minutes,is_published,created_at,updated_at&is_published=eq.true&order=updated_at.desc`;
  } else if (resource === 'guide') {
    const slug = (url.searchParams.get('slug') || '').trim().toLowerCase();
    if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
      return jsonError('Invalid guide slug.', 400);
    }
    flightKey = `${resource}:${slug}`;
    upstreamUrl = `${supabaseUrl}/rest/v1/guides?select=id,slug,title,subtitle,category,content,cover_image,read_time_minutes,is_published,created_at,updated_at&slug=eq.${encodeURIComponent(slug)}&is_published=eq.true&limit=1`;
  } else if (resource === 'about-team') {
    upstreamUrl = `${supabaseUrl}/rest/v1/about_team_members?select=id,name,role,bio,avatar_url,sort_order,is_published&is_published=eq.true&order=sort_order.asc`;
  } else if (resource === 'settings') {
    upstreamUrl = `${supabaseUrl}/rest/v1/system_settings?select=id,maintenance_mode,maintenance_message,allow_new_signups,signups_closed_message,feature_flags,alert_user_threshold,updated_at&id=eq.global&limit=1`;
  } else if (resource === 'public-slug') {
    const slug = (url.searchParams.get('slug') || '').trim().toLowerCase();
    if (!slug || slug.length > 80) {
      return jsonError('Invalid slug.', 400);
    }
    flightKey = `${resource}:${slug}`;
    upstreamUrl = `${supabaseUrl}/rest/v1/rpc/resolve_linkos_public_slug`;
    method = 'POST';
    body = JSON.stringify({ p_slug: slug });
  } else if (resource === 'public-domain') {
    const host = (url.searchParams.get('host') || '').trim().toLowerCase();
    if (!host || host.length > 253) {
      return jsonError('Invalid host.', 400);
    }
    flightKey = `${resource}:${host}`;
    upstreamUrl = `${supabaseUrl}/rest/v1/rpc/resolve_linkos_custom_domain`;
    method = 'POST';
    body = JSON.stringify({ p_host: host });
  }

  try {
    const result = await fetchUpstreamSingleflight(flightKey, upstreamUrl, method, anonKey, body);
    if (result.status < 200 || result.status >= 300) {
      return new Response(result.body || JSON.stringify({ error: 'Upstream error' }), {
        status: result.status,
        headers: {
          'content-type': 'application/json; charset=utf-8',
          'cache-control': 'private, no-store',
        },
      });
    }

    const cacheControl = `public, max-age=0, s-maxage=${ttl.sMaxAge}, stale-while-revalidate=${ttl.swr}`;
    const ifNoneMatch = request.headers.get('if-none-match');
    if (result.etag && ifNoneMatch && normalizeETag(ifNoneMatch) === normalizeETag(result.etag)) {
      return new Response(null, {
        status: 304,
        headers: {
          etag: result.etag,
          'cache-control': cacheControl,
          'x-linkos-cache': 'edge-eligible',
        },
      });
    }

    return new Response(result.body, {
      status: 200,
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': cacheControl,
        ...(result.etag ? { etag: result.etag } : {}),
        'x-linkos-cache': 'edge-eligible',
      },
    });
  } catch {
    return jsonError('Failed to reach upstream.', 502);
  }
};
