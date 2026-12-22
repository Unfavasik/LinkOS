/**
 * Shared URL sanitization helpers to prevent XSS via javascript:, vbscript:,
 * data:text/html, data:image/svg+xml, and protocol-relative redirects.
 */

const ALLOWED_LINK_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:']);
const ALLOWED_EXTERNAL_PROTOCOLS = new Set(['http:', 'https:']);
const SAFE_DATA_IMAGE_RE = /^data:image\/(webp|jpeg|jpg|png|gif|bmp);base64,[A-Za-z0-9+/=]+$/i;

function normalizeInput(raw: string | null | undefined): string {
  return typeof raw === 'string' ? raw.trim() : '';
}

/**
 * Allows http:, https:, mailto:, tel:, and same-origin relative paths (excluding // and \).
 * Returns null for unsafe or malformed URLs.
 */
export function toSafeHref(raw: string | null | undefined): string | null {
  const value = normalizeInput(raw);
  if (!value) return null;
  // Block ASCII control characters (prevents java\tscript: / \n bypasses)
  if (/[\u0000-\u001F\u007F]/.test(value)) return null;

  // Allow safe relative paths/hash links without invoking URL base quirk on //
  if (value.startsWith('#')) return value;
  if (value.startsWith('/')) {
    if (value.startsWith('//') || value.includes('\\')) return null;
    return value;
  }

  try {
    const parsed = new URL(value);
    if (!ALLOWED_LINK_PROTOCOLS.has(parsed.protocol)) return null;
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Allows only explicit http: or https: URLs. Returns null for everything else.
 */
export function toSafeExternalUrl(raw: string | null | undefined): string | null {
  const value = normalizeInput(raw);
  if (!value) return null;
  if (/[\u0000-\u001F\u007F]/.test(value)) return null;
  if (value.startsWith('//') || value.includes('\\')) return null;

  try {
    const parsed = new URL(value);
    if (!ALLOWED_EXTERNAL_PROTOCOLS.has(parsed.protocol)) return null;
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Returns a safe Google Maps / external maps URL, falling back to a safe Maps
 * search URL if the user-provided google_maps_url is missing or unsafe.
 */
export function toSafeMapsUrl(rawMapsUrl: string | null | undefined, fallbackQuery: string): string {
  const safe = toSafeExternalUrl(rawMapsUrl);
  if (safe) return safe;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fallbackQuery)}`;
}

/**
 * Allows safe Instagram link: accepts an explicit http/https URL or constructs
 * an https://instagram.com/<handle> URL from a sanitized handle.
 */
export function toSafeInstagramUrl(rawInstagram: string | null | undefined, cleanHandle: string): string | null {
  const value = normalizeInput(rawInstagram);
  if (value && /^https?:/i.test(value)) {
    return toSafeExternalUrl(value);
  }
  const safeHandle = cleanHandle.replace(/[^a-zA-Z0-9._]/g, '');
  if (!safeHandle) return null;
  return `https://instagram.com/${safeHandle}`;
}

/**
 * Validates support ticket / message attachment URLs for preview and download.
 * Allows https:, http:, and raster base64 image data URLs only (rejects SVG, HTML, javascript:).
 */
export function toSafeAttachmentUrl(raw: string | null | undefined): string | null {
  const value = normalizeInput(raw);
  if (!value) return null;
  if (/[\u0000-\u001F\u007F]/.test(value)) return null;
  if (SAFE_DATA_IMAGE_RE.test(value)) return value;
  return toSafeExternalUrl(value);
}
