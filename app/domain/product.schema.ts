import { z } from 'zod';
import { NormalizedStringSchema, NormalizedMultilineStringSchema } from '~/domain/shared.schema';
import { parseJalaliString } from '~/core/jalali';

export const DEFAULT_PRODUCT_PRICING = {
  pricePerKgArabica: 2200000,
  pricePerKgRobusta: 1800000,
} as const;

export const DEFAULT_STOCK_GRAMS = 150000;
export const DEFAULT_TEHRAN_DELIVERY_FEE = 70000;

export const ProductPricingSchema = z.object({
  pricePerKgArabica: z.number().int().min(1),
  pricePerKgRobusta: z.number().int().min(1),
});

export const ProductDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  stockGrams: z.number().int().min(0),
  pricing: ProductPricingSchema.nullable(),
  tehranDeliveryFee: z.number().int().min(0).default(DEFAULT_TEHRAN_DELIVERY_FEE),
  lastRoastDate: z.string().nullable().optional(),
});

export const ProductSummaryOptionSchema = z.object({
  id: z.string(),
  name: z.string(),
});

const roastDateRefine = (val?: string | null): boolean => {
  if (!val || val.trim() === '') return true;
  const clean = val.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(clean)) {
    const d = new Date(clean);
    return !Number.isNaN(d.getTime());
  }
  return parseJalaliString(clean) !== null;
};

export const UpdateProductDetailsInputSchema = z.object({
  productId: z.string().min(1, 'شناسه کالا نامعتبر است.'),
  pricePerKgArabica: z.number().int().min(1, 'قیمت هر کیلوگرم عربیکا باید بزرگتر از صفر باشد.'),
  pricePerKgRobusta: z.number().int().min(1, 'قیمت هر کیلوگرم روبوستا باید بزرگتر از صفر باشد.'),
  stockGrams: z.number().int().min(0, 'موجودی فیزیکی کل نمی‌تواند منفی باشد.'),
  tehranDeliveryFee: z.number().int().min(0, 'کرایه پیک نمی‌تواند منفی باشد.').optional(),
  lastRoastDate: z
    .string()
    .nullable()
    .optional()
    .refine(roastDateRefine, {
      message: 'فرمت تاریخ آخرین رست نامعتبر است.',
    }),
});

export const UpdateProductBasicInfoInputSchema = z.object({
  productId: z.string().min(1, 'شناسه کالا نامعتبر است.'),
  name: NormalizedStringSchema.pipe(z.string().min(1, 'نام کالا نمی‌تواند خالی باشد.')),
  description: NormalizedMultilineStringSchema.pipe(
    z.string().min(1, 'توضیحات کالا نمی‌تواند خالی باشد.'),
  ),
});

export type ProductPricing = z.infer<typeof ProductPricingSchema>;
export type ProductDto = z.infer<typeof ProductDtoSchema>;
export type ProductSummaryOption = z.infer<typeof ProductSummaryOptionSchema>;
export type UpdateProductDetailsInput = z.infer<typeof UpdateProductDetailsInputSchema>;
export type UpdateProductBasicInfoInput = z.infer<typeof UpdateProductBasicInfoInputSchema>;
