export interface UploadValidationOptions {
  allowedMimeTypes?: readonly string[];
  allowedExtensions?: readonly string[];
  maxBytes?: number;
}

export type UploadValidationResult =
  | { ok: true; cleanName: string; size: number; mimeType: string }
  | { ok: false; error: string };

export const DEFAULT_ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;

export const DEFAULT_ALLOWED_IMAGE_EXTENSIONS = [
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
] as const;

export const DEFAULT_MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

const DANGEROUS_EXTENSIONS = new Set([
  '.svg',
  '.html',
  '.htm',
  '.js',
  '.mjs',
  '.cjs',
  '.exe',
  '.bat',
  '.cmd',
  '.sh',
  '.ps1',
  '.php',
  '.py',
]);

export function sanitizeUploadFilename(name: string): string {
  const base = name.split(/[/\\]/).pop() || 'upload';
  return base.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
}

export function validateUploadFile(
  file: { name: string; size: number; type: string },
  options: UploadValidationOptions = {},
): UploadValidationResult {
  const allowedMimes = options.allowedMimeTypes ?? DEFAULT_ALLOWED_IMAGE_MIME_TYPES;
  const allowedExts = options.allowedExtensions ?? DEFAULT_ALLOWED_IMAGE_EXTENSIONS;
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_UPLOAD_BYTES;

  const cleanName = sanitizeUploadFilename(file.name);
  const lowerName = cleanName.toLowerCase();
  const dotIdx = lowerName.lastIndexOf('.');
  const ext = dotIdx >= 0 ? lowerName.slice(dotIdx) : '';

  if (!ext || DANGEROUS_EXTENSIONS.has(ext) || !allowedExts.includes(ext)) {
    return {
      ok: false,
      error: `Unsupported file type. Allowed extensions: ${allowedExts.join(', ')}.`,
    };
  }

  const mime = (file.type || '').trim().toLowerCase();
  if (!mime || !allowedMimes.includes(mime)) {
    return {
      ok: false,
      error: `Unsupported file MIME type (${mime || 'unknown'}).`,
    };
  }

  if (!Number.isFinite(file.size) || file.size <= 0) {
    return { ok: false, error: 'File is empty.' };
  }

  if (file.size > maxBytes) {
    const maxMb = (maxBytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, '');
    return { ok: false, error: `File exceeds the ${maxMb} MB size limit.` };
  }

  return { ok: true, cleanName, size: file.size, mimeType: mime };
}
