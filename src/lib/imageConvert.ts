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

/** Images accepted by the conversion pipeline (raster only; SVG disallowed). Output is always WebP. */
export function isSupportedImageFile(file: File): boolean {
  return /^(image\/(jpeg|jpg|png|webp|gif|bmp|avif))$/i.test(file.type);
}

/** Verify leading magic bytes match a supported raster image format (do not trust file.type alone). */
export async function hasValidImageMagicBytes(file: File): Promise<boolean> {
  const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  if (header.length < 4) return false;
  // JPEG: FF D8 FF
  if (header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) return true;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    header.length >= 8 &&
    header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e && header[3] === 0x47 &&
    header[4] === 0x0d && header[5] === 0x0a && header[6] === 0x1a && header[7] === 0x0a
  ) return true;
  // GIF: GIF87a / GIF89a
  if (
    header.length >= 6 &&
    header[0] === 0x47 && header[1] === 0x49 && header[2] === 0x46 && header[3] === 0x38 &&
    (header[4] === 0x37 || header[4] === 0x39) && header[5] === 0x61
  ) return true;
  // WEBP: RIFF....WEBP
  if (
    header.length >= 12 &&
    header[0] === 0x52 && header[1] === 0x49 && header[2] === 0x46 && header[3] === 0x46 &&
    header[8] === 0x57 && header[9] === 0x45 && header[10] === 0x42 && header[11] === 0x50
  ) return true;
  // BMP: BM
  if (header[0] === 0x42 && header[1] === 0x4d) return true;
  // AVIF: ....ftypavif / ftypavis
  if (
    header.length >= 12 &&
    header[4] === 0x66 && header[5] === 0x74 && header[6] === 0x79 && header[7] === 0x70 &&
    header[8] === 0x61 && header[9] === 0x76 && header[10] === 0x69 && (header[11] === 0x66 || header[11] === 0x73)
  ) return true;
  return false;
}

/** Verify leading magic bytes match a supported video container format. */
export async function hasValidVideoMagicBytes(file: File): Promise<boolean> {
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (header.length < 4) return false;
  // WebM / MKV (EBML): 1A 45 DF A3
  if (header[0] === 0x1a && header[1] === 0x45 && header[2] === 0xdf && header[3] === 0xa3) return true;
  // MP4 / MOV (ISO BMFF): ....ftyp
  if (
    header.length >= 8 &&
    header[4] === 0x66 && header[5] === 0x74 && header[6] === 0x79 && header[7] === 0x70
  ) return true;
  // Ogg: OggS
  if (header[0] === 0x4f && header[1] === 0x67 && header[2] === 0x67 && header[3] === 0x53) return true;
  return false;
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
  if (!(await hasValidImageMagicBytes(file))) {
    throw new Error('Selected file is not a valid image.');
  }
  if (file.type === 'image/webp' && file.size <= 2 * 1024 * 1024) return file;
  const converted = await convertToWebp(file, { maxSize: 1600, square: false, quality: 0.85 });
  if (converted.type !== 'image/webp' || !converted.name.toLowerCase().endsWith('.webp')) {
    throw new Error('Could not process this image. Please choose another image.');
  }
  return converted;
}

export async function convertToWebp(file: File, options: WebpConvertOptions = {}): Promise<File> {
  const { maxSize = DEFAULT_MAX_SIZE, quality = DEFAULT_QUALITY, square = true } = options;

  if (!(await hasValidImageMagicBytes(file))) {
    throw new Error('Selected file is not a valid image.');
  }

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
