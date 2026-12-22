import { z } from 'zod';
import { parseJalaliString } from '../core/jalali';

export const DEFAULT_PRODUCT_PRICING = {
  pricePerKgArabica: 2200000,
  pricePerKgRobusta: 1800000,
} as const;

import {
  DEFAULT_TEHRAN_DELIVERY_FEE,
  DEFAULT_OTHER_CITIES_DELIVERY_FEE,
} from './shipping.schema';

export const DEFAULT_STOCK_ARABICA_GRAMS = 75000;
export const DEFAULT_STOCK_ROBUSTA_GRAMS = 75000;
export const DEFAULT_MIN_CUSTOM_WEIGHT_GRAMS = 500;
export const DEFAULT_MAX_CUSTOM_WEIGHT_GRAMS = 25000;

export const ProductPricingSchema = z.object({
  pricePerKgArabica: z.number().int().min(1),
  pricePerKgRobusta: z.number().int().min(1),
});

export const ProductDtoSchema = z.object({
  id: z.string(),
  sectionId: z.string().nullable().optional(),
  name: z.string(),
  description: z.string(),
  stockArabicaGrams: z.number().int().min(0),
  stockRobustaGrams: z.number().int().min(0),
  allowCustomWeight: z.boolean().default(true),
  minCustomWeightGrams: z
    .number()
    .int()
    .min(100)
    .default(DEFAULT_MIN_CUSTOM_WEIGHT_GRAMS),
  maxCustomWeightGrams: z
    .number()
    .int()
    .min(100)
    .default(DEFAULT_MAX_CUSTOM_WEIGHT_GRAMS),
  pricing: ProductPricingSchema.nullable(),
  tehranDeliveryFee: z.number().int().min(0).default(DEFAULT_TEHRAN_DELIVERY_FEE),
  otherCitiesDeliveryFee: z
    .number()
    .int()
    .min(0)
    .default(DEFAULT_OTHER_CITIES_DELIVERY_FEE),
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
  stockArabicaGrams: z
    .number()
    .int()
    .min(0, 'موجودی دانه عربیکا نمی‌تواند منفی باشد.')
    .max(MAX_SAFE_PG_INT, 'موجودی انبار بیش از حد مجاز است.'),
  stockRobustaGrams: z
    .number()
    .int()
    .min(0, 'موجودی دانه روبوستا نمی‌تواند منفی باشد.')
    .max(MAX_SAFE_PG_INT, 'موجودی انبار بیش از حد مجاز است.'),
  expectedStockArabicaGrams: z
    .number()
    .int()
    .min(0)
    .max(MAX_SAFE_PG_INT)
    .optional(),
  expectedStockRobustaGrams: z
    .number()
    .int()
    .min(0)
    .max(MAX_SAFE_PG_INT)
    .optional(),
  allowCustomWeight: z.boolean().optional(),
  minCustomWeightGrams: z.number().int().min(100).max(50000).optional(),
  maxCustomWeightGrams: z.number().int().min(100).max(50000).optional(),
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
  lastRoastDate: z
    .string()
    .nullable()
    .optional()
    .refine(roastDateRefine, {
      message: 'فرمت تاریخ آخرین رست نامعتبر است.',
    }),
}).refine(
  (data) =>
    data.minCustomWeightGrams === undefined ||
    data.maxCustomWeightGrams === undefined ||
    data.minCustomWeightGrams <= data.maxCustomWeightGrams,
  {
    message: 'حداقل وزن دلخواه نمی‌تواند بیشتر از حداکثر وزن دلخواه باشد.',
    path: ['minCustomWeightGrams'],
  },
);

export type ProductPricing = z.infer<typeof ProductPricingSchema>;
export type ProductDto = z.infer<typeof ProductDtoSchema>;
export type ProductSummaryOption = z.infer<typeof ProductSummaryOptionSchema>;
export type UpdateProductDetailsInput = z.infer<typeof UpdateProductDetailsInputSchema>;
