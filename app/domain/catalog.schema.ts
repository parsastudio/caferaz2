import { z } from 'zod';
import {
  NormalizedStringSchema,
  NormalizedMultilineStringSchema,
} from './shared.schema';
import { SafeImageUrlSchema } from './section.schema';

const MAX_SAFE_PG_INT = 2_000_000_000;

export const CatalogItemDtoSchema = z.object({
  id: z.string(),
  sectionId: z.string(),
  title: z.string(),
  subtitle: z.string(),
  description: z.string(),
  unitLabel: z.string(),
  price: z.number().int().min(1),
  stockCount: z.number().int().min(0),
  trackStock: z.boolean(),
  imageUrl: z.string().nullable(),
  badgeText: z.string().nullable(),
  isFeatured: z.boolean(),
  isActive: z.boolean(),
  sortOrder: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const CreateCatalogItemInputSchema = z.object({
  sectionId: z.string().min(1, 'انتخاب بخش الزامی است.'),
  title: NormalizedStringSchema.pipe(
    z.string().min(2, 'نام محصول باید حداقل ۲ حرف باشد.').max(140),
  ),
  subtitle: NormalizedStringSchema.pipe(z.string().max(200)).default(''),
  description: NormalizedMultilineStringSchema.pipe(
    z.string().max(2000),
  ).default(''),
  unitLabel: NormalizedStringSchema.pipe(
    z.string().min(1, 'مشخصه بسته‌بندی (مثلاً شیشه ۲۰۰ گرمی) الزامی است.').max(80),
  ),
  price: z
    .number()
    .int('قیمت باید عدد صحیح باشد.')
    .min(1, 'قیمت محصول باید بزرگ‌تر از صفر باشد.')
    .max(MAX_SAFE_PG_INT, 'قیمت بیش از حد مجاز است.'),
  stockCount: z
    .number()
    .int('موجودی عددی باید عدد صحیح باشد.')
    .min(0, 'موجودی نمی‌تواند منفی باشد.')
    .max(MAX_SAFE_PG_INT, 'موجودی بیش از حد مجاز است.')
    .default(0),
  trackStock: z.boolean().default(true),
  imageUrl: SafeImageUrlSchema.nullable().optional(),
  badgeText: NormalizedStringSchema.pipe(z.string().max(40))
    .nullable()
    .optional(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(1000).default(0),
});

export const UpdateCatalogItemInputSchema =
  CreateCatalogItemInputSchema.partial();

export const PatchCatalogItemFlagsSchema = z
  .object({
    isActive: z.boolean().optional(),
    isFeatured: z.boolean().optional(),
  })
  .refine(
    (data) => data.isActive !== undefined || data.isFeatured !== undefined,
    { message: 'حداقل یکی از فیلدهای وضعیت باید ارسال شود.' },
  );

export type CatalogItemDto = z.infer<typeof CatalogItemDtoSchema>;
export type CreateCatalogItemInput = z.infer<
  typeof CreateCatalogItemInputSchema
>;
export type UpdateCatalogItemInput = z.infer<
  typeof UpdateCatalogItemInputSchema
>;
export const CatalogSortOptionSchema = z.enum([
  'recommended',
  'price_asc',
  'price_desc',
]);

export const CatalogViewModeSchema = z.enum(['gallery', 'ledger']);

export const CatalogFilterOptionsSchema = z.object({
  badge: z.string().nullable().default(null),
  inStockOnly: z.boolean().default(false),
  sortBy: CatalogSortOptionSchema.default('recommended'),
});

export type PatchCatalogItemFlagsInput = z.infer<
  typeof PatchCatalogItemFlagsSchema
>;
export type CatalogSortOption = z.infer<typeof CatalogSortOptionSchema>;
export type CatalogViewMode = z.infer<typeof CatalogViewModeSchema>;
export type CatalogFilterOptions = z.infer<typeof CatalogFilterOptionsSchema>;
