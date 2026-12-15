import {
  computeRotatedBoundingBox,
  computeScaledCropSize,
  normalizeRotation,
} from './avatarCropMath';

/**
 * Client-side image -> WebP conversion via canvas.
 * Every image upload is normalized to WebP before storage.
 */

const DEFAULT_MAX_SIZE = 512;
const DEFAULT_QUALITY = 0.85;
const MAX_RAW_IMAGE_BYTES = 20 * 1024 * 1024;

/** Raw input limit applied before browser-side WebP conversion. */
export function getMaxRawImageBytes(): number {
  return MAX_RAW_IMAGE_BYTES;
}

/** Images accepted by the conversion pipeline. Output is always WebP. */
export function isSupportedImageFile(file: File): boolean {
  return /^(image\/(jpeg|jpg|png|webp|svg\+xml|gif|bmp|avif))$/i.test(file.type);
}

async function loadImageSource(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file);
    } catch {
      // Some formats (e.g. certain SVGs) fail here — fall back to <img> below.
    }
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read the selected image.'));
    };
    img.src = url;
  });
}

export interface WebpConvertOptions {
  /** Longest side of the output image in px (default 512). */
  maxSize?: number;
  /** WebP quality 0-1 (default 0.85). */
  quality?: number;
  /** Center-crop to a square before resizing (default true). */
  square?: boolean;
}

export interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CropToWebpOptions extends Pick<WebpConvertOptions, 'maxSize' | 'quality'> {
  /** Optional clockwise rotation in degrees (0, 90, 180, 270, etc.). */
  rotation?: number;
}

/**
 * Crop a region (in source-image pixels, e.g. from react-easy-crop's
 * croppedAreaPixels) out of the file and export it as an optimized WebP.
 */
export async function cropToWebp(
  file: File,
  area: CropArea,
  options: CropToWebpOptions = {}
): Promise<File> {
  const { maxSize = DEFAULT_MAX_SIZE, quality = DEFAULT_QUALITY, rotation = 0 } = options;
  if (!area.width || !area.height) throw new Error('Please select a crop area.');

  const source = await loadImageSource(file);
  const srcWidth = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
  const srcHeight = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
  if (!srcWidth || !srcHeight) throw new Error('Could not read the selected image.');

  const normalizedRot = normalizeRotation(rotation);
  const { width: outW, height: outH } = computeScaledCropSize(area.width, area.height, maxSize);
  if (!outW || !outH) throw new Error('Please select a crop area.');

  let drawSource: CanvasImageSource = source as CanvasImageSource;
  if (normalizedRot !== 0) {
    const bBox = computeRotatedBoundingBox(srcWidth, srcHeight, normalizedRot);
    const rotCanvas = document.createElement('canvas');
    rotCanvas.width = Math.max(1, bBox.width);
    rotCanvas.height = Math.max(1, bBox.height);
    const rotCtx = rotCanvas.getContext('2d');
    if (!rotCtx) throw new Error('Canvas is not supported in this browser.');
    rotCtx.translate(rotCanvas.width / 2, rotCanvas.height / 2);
    rotCtx.rotate((normalizedRot * Math.PI) / 180);
    rotCtx.drawImage(source as CanvasImageSource, -srcWidth / 2, -srcHeight / 2);
    drawSource = rotCanvas;
  }

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not supported in this browser.');
  ctx.drawImage(
    drawSource,
    area.x,
    area.y,
    area.width,
    area.height,
    0,
    0,
    outW,
    outH
  );

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/webp', quality)
  );
  if (!blob) throw new Error('Image processing is not supported in this browser.');

  const baseName =
    file.name.replace(/\.[^.]+$/, '').replace(/[^a-z0-9_-]+/gi, '_').slice(0, 40) || 'avatar';
  return new File([blob], `${baseName}_${Date.now()}.webp`, { type: 'image/webp' });
}

/**
 * Ensure an uploaded image is a WebP file before it is stored.
 * Used by StorageService.uploadImage so every upload path (admin and user)
 * saves optimized WebP. SVGs are rasterized to WebP as well.
 * Covers/gallery keep their aspect ratio (no square crop) and allow up to
 * 1600px so quality is preserved.
 */
export async function ensureWebp(file: File): Promise<File> {
  if (file.type === 'image/webp' && file.size <= 2 * 1024 * 1024) return file;
  const converted = await convertToWebp(file, { maxSize: 1600, square: false, quality: 0.85 });
  if (converted.type !== 'image/webp' || !converted.name.toLowerCase().endsWith('.webp')) {
    throw new Error('Could not process this image. Please choose another image.');
  }
  return converted;
}

export async function convertToWebp(file: File, options: WebpConvertOptions = {}): Promise<File> {
  const { maxSize = DEFAULT_MAX_SIZE, quality = DEFAULT_QUALITY, square = true } = options;

  // Already an optimized WebP within the size budget — upload as-is.
  if (file.type === 'image/webp' && file.size <= 2 * 1024 * 1024) return file;

  const source = await loadImageSource(file);
  const srcWidth = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
  const srcHeight = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
  if (!srcWidth || !srcHeight) throw new Error('Could not read the selected image.');

  // Center-crop to a square when requested
  let sx = 0;
  let sy = 0;
  let sw = srcWidth;
  let sh = srcHeight;
  if (square && srcWidth !== srcHeight) {
    const side = Math.min(srcWidth, srcHeight);
    sx = (srcWidth - side) / 2;
    sy = (srcHeight - side) / 2;
    sw = side;
    sh = side;
  }

  const scale = Math.min(1, maxSize / Math.max(sw, sh));
  const outW = Math.max(1, Math.round(sw * scale));
  const outH = Math.max(1, Math.round(sh * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not supported in this browser.');
  ctx.drawImage(source as CanvasImageSource, sx, sy, sw, sh, 0, 0, outW, outH);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/webp', quality)
  );
  if (!blob) throw new Error('Image processing is not supported in this browser.');

  const baseName =
    file.name.replace(/\.[^.]+$/, '').replace(/[^a-z0-9_-]+/gi, '_').slice(0, 40) || 'avatar';
  return new File([blob], `${baseName}_${Date.now()}.webp`, { type: 'image/webp' });
}
