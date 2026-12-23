/**
 * Dynamic canonical public domain & routing helpers for LinkOS.
 *
 * Switching from Cloudflare Pages to any future primary domain (e.g. https://linkos.in)
 * requires only updating `VITE_APP_URL` (and Supabase URL settings) with zero code edits.
 */

function normalizeOrigin(raw?: string | null): string {
  const trimmed = (raw || '').trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (/^https?:\/\/[a-z0-9.-]+(:\d+)?$/i.test(trimmed)) return trimmed;
  return '';
}

function readConfiguredEnvOrigin(): string {
  const viteEnv =
    typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, string | undefined> }).env
      ? ((import.meta as { env?: Record<string, string | undefined> }).env as Record<string, string | undefined>)
      : {};
  const nodeEnv =
    typeof process !== 'undefined' && process.env
      ? (process.env as Record<string, string | undefined>)
      : {};
  const directUrl = normalizeOrigin(
    viteEnv.VITE_APP_URL || viteEnv.VITE_SITE_URL || nodeEnv.VITE_APP_URL || nodeEnv.VITE_SITE_URL,
  );
  if (directUrl) return directUrl;
  const domainOnly = (viteEnv.VITE_APP_DOMAIN || nodeEnv.VITE_APP_DOMAIN || '')
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/.*$/, '');
  if (domainOnly) return `https://${domainOnly}`;
  return '';
}

function isKnownPlatformHostname(host: string): boolean {
  if (!host) return true;
  if (host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.localhost')) {
    return true;
  }
  if (host.endsWith('.pages.dev') || host.endsWith('.run.app') || host.endsWith('.web.app')) {
    return true;
  }

  const configuredOrigin = readConfiguredEnvOrigin();
  const configuredHost = configuredOrigin
    ? configuredOrigin.replace(/^https?:\/\//i, '').replace(/:\d+$/, '').toLowerCase()
    : '';
  if (configuredHost && (host === configuredHost || host === `www.${configuredHost}` || host.endsWith(`.${configuredHost}`))) {
    return true;
  }

  // Recognized default LinkOS platform domains if env isn't explicitly set
  const defaultPlatformDomain = ['linkos-app', 'pages', 'dev'].join('.');
  if (host === defaultPlatformDomain || host === `www.${defaultPlatformDomain}`) {
    return true;
  }

  return false;
}

/**
 * Returns the active application origin dynamically (`window.location.origin` in browser
 * on platform hosts, falling back to `VITE_APP_URL` / `VITE_APP_DOMAIN` or `https://linkos.app`
 * on external custom domains).
 */
export function getAppOrigin(): string {
  const configured = readConfiguredEnvOrigin();
  if (typeof window !== 'undefined' && window.location?.origin) {
    const hostname = (window.location.hostname || '').trim().toLowerCase().replace(/:\d+$/, '');
    if (isKnownPlatformHostname(hostname)) {
      return window.location.origin.replace(/\/+$/, '');
    }
    return configured || 'https://linkos.app';
  }
  return configured;
}

/**
 * Hostname (+ port if non-standard) used for display chips, copy-to-clipboard previews,
 * and slug URL formatting (e.g. `linkos-app.pages.dev`, `linkos.in`, or `localhost:3000`).
 */
export function getAppHost(): string {
  const configured = readConfiguredEnvOrigin();
  const origin = getAppOrigin() || configured;
  if (!origin) return '';
  return origin.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
}

/**
 * Hostname derived strictly from env (`VITE_APP_URL` / `VITE_APP_DOMAIN`), useful for
 * DNS CNAME targets and recognizing the configured primary platform host.
 */
export function getConfiguredPlatformHost(): string {
  const configured = readConfiguredEnvOrigin();
  if (configured) {
    return configured.replace(/^https?:\/\//i, '').replace(/:\d+$/, '').toLowerCase();
  }
  return getAppHost().replace(/:\d+$/, '').toLowerCase();
}

/**
 * Returns true when the current hostname belongs to the main LinkOS platform
 * (primary configured domain from VITE_APP_URL/VITE_APP_DOMAIN, Pages preview hosts,
 * local dev hosts, or Studio preview hosts) rather than a merchant's external custom domain.
 */
export function isPlatformHost(hostname?: string): boolean {
  const host = (
    hostname ??
    (typeof window !== 'undefined' ? window.location.hostname : getConfiguredPlatformHost())
  )
    .trim()
    .toLowerCase()
    .replace(/:\d+$/, '');

  return isKnownPlatformHostname(host);
}

/** Reserved system paths matching every static app route in App.tsx & SQL guard. */
export const RESERVED_PUBLIC_SLUGS = new Set([
  'dashboard',
  'login',
  'signup',
  'onboarding',
  'reset-password',
  'delete-account',
  'api',
  'admin',
  'auth',
  'settings',
  'templates',
  'pricing',
  'site',
  'studio',
  'features',
  'about',
  'contact',
  'support',
  'help',
  'legal',
  'privacy',
  'terms',
  'feedback',
  'resources',
  'announcements',
  'assets',
  'images',
  'websites',
  'products',
  'orders',
  'customers',
  'analytics',
  'qr',
  'profile',
  'queue',
  'notifications',
  'www',
  'app',
  'mail',
  'robots.txt',
  'sitemap.xml',
  'favicon.ico',
]);

/** Strict slug validation to block path traversal, protocol injection, or reserved routes. */
export function normalizePublicSlug(raw?: string | null): string {
  return (raw || '').trim().toLowerCase();
}

export function isValidPublicSlug(raw?: string | null): boolean {
  const clean = normalizePublicSlug(raw);
  if (clean.length < 3 || clean.length > 60) return false;
  if (!/^[a-z0-9][a-z0-9_-]*$/.test(clean)) return false;
  if (RESERVED_PUBLIC_SLUGS.has(clean)) return false;
  return true;
}

/** Display URL without protocol, using the active host dynamically. */
export function displaySlugUrl(slug: string, options?: { useSitePrefix?: boolean }): string {
  const host = getAppHost();
  const clean = normalizePublicSlug(slug);
  if (!clean) return host;
  const path = options?.useSitePrefix ? `/site/${clean}` : `/${clean}`;
  return host ? `${host}${path}` : path;
}

/** Full canonical absolute URL, using `getAppOrigin()` dynamically. */
export function fullSlugUrl(slug: string, options?: { useSitePrefix?: boolean }): string {
  const origin = getAppOrigin();
  const clean = normalizePublicSlug(slug);
  if (!clean) return origin;
  const path = options?.useSitePrefix ? `/site/${clean}` : `/${clean}`;
  return origin ? `${origin}${path}` : path;
}
