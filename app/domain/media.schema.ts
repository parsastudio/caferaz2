import { z } from 'zod';

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const MEDIA_UPLOAD_FILENAME_REGEX = /^[a-f0-9-]{36}\.webp$/i;

export const MediaPurposeSchema = z.enum([
  'section_cover',
  'catalog_item',
  'blend_image',
]);

export const MediaAssetDtoSchema = z.object({
  id: z.string(),
  filename: z.string(),
  url: z.string(),
  mimeType: z.string(),
  sizeBytes: z.number().int().min(1),
  width: z.number().int().min(1),
  height: z.number().int().min(1),
  createdAt: z.string(),
});

export const UploadMediaResultSchema = z.object({
  success: z.literal(true),
  asset: MediaAssetDtoSchema,
});

export type MediaPurpose = z.infer<typeof MediaPurposeSchema>;
export type MediaAssetDto = z.infer<typeof MediaAssetDtoSchema>;
export type UploadMediaResult = z.infer<typeof UploadMediaResultSchema>;
