/**
 * Fetches public, non-personalized data through the Cloudflare Pages edge-cached
 * `/api/public-cache` endpoint when running on a deployed Pages host.
 * Returns `null` on localhost/dev or if the edge endpoint is unavailable so callers
 * seamlessly fall back to direct Supabase queries.
 */
export async function fetchFromPublicEdgeCache<T>(
  resource: string,
  params?: Record<string, string>,
): Promise<T | null> {
  if (typeof window === 'undefined') return null;
  const host = window.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1') {
    return null;
  }

  try {
    const search = new URLSearchParams({ resource, ...(params ?? {}) });
    const res = await fetch(`/api/public-cache?${search.toString()}`, {
      method: 'GET',
      headers: { accept: 'application/json' },
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}
