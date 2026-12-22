import { z } from 'zod';
import { parseJalaliString } from '../core/jalali';

export const DEFAULT_PRODUCT_PRICING = {
  pricePerKgArabica: 2200000,
  pricePerKgRobusta: 1800000,
} as const;

export const DEFAULT_STOCK_GRAMS = 150000;
export const DEFAULT_TEHRAN_DELIVERY_FEE = 100000;
export const DEFAULT_OTHER_CITIES_DELIVERY_FEE = 200000;
export const DEFAULT_FREE_SHIPPING_MIN_WEIGHT_GRAMS: number | null = 3000;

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
  otherCitiesDeliveryFee: z
    .number()
    .int()
    .min(0)
    .default(DEFAULT_OTHER_CITIES_DELIVERY_FEE),
  freeShippingMinWeightGrams: z
    .number()
    .int()
    .min(500)
    .nullable()
    .optional()
    .default(DEFAULT_FREE_SHIPPING_MIN_WEIGHT_GRAMS),
  lastRoastDate: z.string().nullable().optional(),
});

export const ProductSummaryOptionSchema = z.object({
  id: z.string(),
  name: z.string(),
});

const roastDateRefine = (val?: string | null): boolean => {
  if (!val || val.trim() === '') return true;
  const clean = val.trim();
  if (/^\d{4}-\d{2}-\d{2}(?:T[\d:.]+(?:Z|[+-]\d{2}:\d{2}))?$/.test(clean)) {
    const d = new Date(clean);
    return !Number.isNaN(d.getTime());
  }
  return parseJalaliString(clean) !== null;
};

const MAX_SAFE_PG_INT = 2_000_000_000;

export const UpdateProductDetailsInputSchema = z.object({
  productId: z.string().min(1, 'شناسه کالا نامعتبر است.'),
  pricePerKgArabica: z
    .number()
    .int()
    .min(1, 'قیمت هر کیلوگرم عربیکا باید بزرگتر از صفر باشد.')
    .max(MAX_SAFE_PG_INT, 'قیمت عربیکا بیش از حد مجاز است.'),
  pricePerKgRobusta: z
    .number()
    .int()
    .min(1, 'قیمت هر کیلوگرم روبوستا باید بزرگتر از صفر باشد.')
    .max(MAX_SAFE_PG_INT, 'قیمت روبوستا بیش از حد مجاز است.'),
  stockGrams: z
    .number()
    .int()
    .min(0, 'موجودی فیزیکی کل نمی‌تواند منفی باشد.')
    .max(MAX_SAFE_PG_INT, 'موجودی انبار بیش از حد مجاز است.'),
  expectedStockGrams: z.number().int().min(0).max(MAX_SAFE_PG_INT).optional(),
  tehranDeliveryFee: z
    .number()
    .int()
    .min(0, 'کرایه ارسال تهران نمی‌تواند منفی باشد.')
    .max(MAX_SAFE_PG_INT, 'کرایه ارسال تهران بیش از حد مجاز است.')
    .optional(),
  otherCitiesDeliveryFee: z
    .number()
    .int()
    .min(0, 'کرایه ارسال شهرستان نمی‌تواند منفی باشد.')
    .max(MAX_SAFE_PG_INT, 'کرایه ارسال شهرستان بیش از حد مجاز است.')
    .optional(),
  freeShippingMinWeightGrams: z
    .number()
    .int()
    .min(500, 'حداقل وزن ارسال رایگان باید حداقل ۵۰۰ گرم باشد.')
    .max(MAX_SAFE_PG_INT)
    .nullable()
    .optional(),
  lastRoastDate: z
    .string()
    .nullable()
    .optional()
    .refine(roastDateRefine, {
      message: 'فرمت تاریخ آخرین رست نامعتبر است.',
    }),
});

export type ProductPricing = z.infer<typeof ProductPricingSchema>;
export type ProductDto = z.infer<typeof ProductDtoSchema>;
export type ProductSummaryOption = z.infer<typeof ProductSummaryOptionSchema>;
export type UpdateProductDetailsInput = z.infer<typeof UpdateProductDetailsInputSchema>;
