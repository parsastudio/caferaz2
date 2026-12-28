import crypto from 'node:crypto';
import sharp, { type OutputInfo } from 'sharp';
import type { MediaPurpose } from '../../app/domain/media.schema';
import { saveMediaBufferAtomic } from './storage';

export type DetectedImageFormat = 'jpeg' | 'png' | 'webp';

const MAX_DIMENSIONS_BY_PURPOSE: Record<
  MediaPurpose,
  { width: number; height: number }
> = {
  section_cover: { width: 1200, height: 1200 },
  catalog_item: { width: 720, height: 720 },
  blend_image: { width: 720, height: 720 },
};

const MAX_INPUT_PIXELS = 40_000_000;

export function detectImageFormatFromMagicBytes(
  buffer: Buffer,
): DetectedImageFormat | null {
  if (!buffer || buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }

  // WebP: RIFF....WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return 'webp';
  }

  return null;
}

export async function processAndStoreUploadedImage(
  rawBuffer: Buffer,
  purpose: MediaPurpose,
): Promise<{
  filename: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
}> {
  const detectedFormat = detectImageFormatFromMagicBytes(rawBuffer);
  if (!detectedFormat) {
    throw createError({
      statusCode: 400,
      statusMessage:
        'فرمت فایل پشتیبانی نمی‌شود. فقط تصاویر واقعی JPEG، PNG یا WebP مجاز هستند.',
    });
  }

  const maxDims = MAX_DIMENSIONS_BY_PURPOSE[purpose];

  let processedBuffer: Buffer;
  let info: OutputInfo;
  try {
    const result = await sharp(rawBuffer, {
      limitInputPixels: MAX_INPUT_PIXELS,
      failOn: 'error',
    })
      .rotate()
      .resize({
        width: maxDims.width,
        height: maxDims.height,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: 82, effort: 4 })
      .toBuffer({ resolveWithObject: true });

    processedBuffer = result.data;
    info = result.info;
  } catch {
    throw createError({
      statusCode: 400,
      statusMessage:
        'فایل تصویر آسیب‌دیده یا نامعتبر است. لطفاً تصویر سالم دیگری انتخاب کنید.',
    });
  }

  const filename = `${crypto.randomUUID()}.webp`;
  await saveMediaBufferAtomic(filename, processedBuffer);

  return {
    filename,
    mimeType: 'image/webp',
    sizeBytes: info.size,
    width: info.width,
    height: info.height,
  };
}
