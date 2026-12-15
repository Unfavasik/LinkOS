export const AVATAR_MIN_ZOOM = 1;
export const AVATAR_MAX_ZOOM = 3;
export const AVATAR_ZOOM_STEP = 0.25;
export const AVATAR_DEFAULT_MAX_SIZE = 512;

export function clampZoom(value: number, min = AVATAR_MIN_ZOOM, max = AVATAR_MAX_ZOOM): number {
  if (!Number.isFinite(value)) return min;
  const clamped = Math.min(max, Math.max(min, value));
  return Math.round(clamped * 100) / 100;
}

export function stepZoom(current: number, delta: number): number {
  return clampZoom(current + delta);
}

export function normalizeRotation(degrees: number): number {
  if (!Number.isFinite(degrees)) return 0;
  const mod = ((degrees % 360) + 360) % 360;
  return mod === 360 ? 0 : mod;
}

export function rotateClockwise90(current: number): number {
  return normalizeRotation(current + 90);
}

export function computeRotatedBoundingBox(
  width: number,
  height: number,
  rotationDegrees: number,
): { width: number; height: number } {
  const safeW = Math.max(0, Number.isFinite(width) ? width : 0);
  const safeH = Math.max(0, Number.isFinite(height) ? height : 0);
  const rad = (normalizeRotation(rotationDegrees) * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  return {
    width: Math.round(cos * safeW + sin * safeH),
    height: Math.round(sin * safeW + cos * safeH),
  };
}

export function computeScaledCropSize(
  cropWidth: number,
  cropHeight: number,
  maxSize = AVATAR_DEFAULT_MAX_SIZE,
): { width: number; height: number } {
  if (!Number.isFinite(cropWidth) || !Number.isFinite(cropHeight) || cropWidth <= 0 || cropHeight <= 0) {
    return { width: 0, height: 0 };
  }
  const safeMax = Math.max(1, Number.isFinite(maxSize) ? maxSize : AVATAR_DEFAULT_MAX_SIZE);
  const scale = Math.min(1, safeMax / Math.max(cropWidth, cropHeight));
  return {
    width: Math.max(1, Math.round(cropWidth * scale)),
    height: Math.max(1, Math.round(cropHeight * scale)),
  };
}

export function validateAvatarCandidate(
  file: { type: string; size: number },
  maxBytes: number,
): { ok: true } | { ok: false; error: string } {
  if (!file.type || !/^image\/(jpeg|jpg|png|webp|svg\+xml|gif|bmp|avif)$/i.test(file.type)) {
    return { ok: false, error: 'Please choose a valid photo.' };
  }
  if (file.size <= 0) {
    return { ok: false, error: 'The selected photo is empty. Please choose another one.' };
  }
  if (file.size > maxBytes) {
    const mb = Math.max(1, Math.round(maxBytes / (1024 * 1024)));
    return { ok: false, error: `Photo is too large (max ${mb} MB). Please choose a smaller image.` };
  }
  return { ok: true };
}
