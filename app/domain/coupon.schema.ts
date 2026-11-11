import { z } from 'zod';
import {
  NormalizedStringSchema,
  OptionalIranianPhoneSchema,
  OptionalJalaliDateStringSchema,
} from './shared.schema';

export const CouponTypeSchema = z.enum(['product_direct', 'conditional', 'user_code']);
export const DiscountTypeSchema = z.enum(['percentage', 'fixed']);

/**
 * DTO عمومی کوپن‌ها برای کلاینت (صرفاً شامل تخفیف‌های اتوماتیک بدون افشای کدهای مخفی user_code)
 */
export const PublicCouponDtoSchema = z.object({
  id: z.string(),
  type: z.enum(['product_direct', 'conditional']),
  discountType: DiscountTypeSchema,
  discountValue: z.number().int().min(1),
  productId: z.string().optional(),
  minWeightGrams: z.number().int().optional(),
  validFrom: z.string().optional(),
  validTo: z.string().optional(),
  maxDiscountAmount: z.number().int().optional(),
  isActive: z.boolean(),
});

/**
 * DTO کامل کوپن برای پنل ادمین و موتور محاسبه سمت سرور
 */
export const AdminCouponDtoSchema = z.object({
  id: z.string(),
  code: z.string(),
  type: CouponTypeSchema,
  discountType: DiscountTypeSchema,
  discountValue: z.number().int().min(1),
  productId: z.string().optional(),
  minWeightGrams: z.number().int().optional(),
  validFrom: z.string().optional(),
  validTo: z.string().optional(),
  maxDiscountAmount: z.number().int().optional(),
  isActive: z.boolean(),
  deletedAt: z.string().nullable().optional(),
  allowStacking: z.boolean().default(false),
});

export const EvaluableCouponSchema = z.union([
  PublicCouponDtoSchema,
  AdminCouponDtoSchema,
]);

export const CreateCouponInputSchema = z
  .object({
    code: NormalizedStringSchema.optional(),
    type: CouponTypeSchema,
    discountType: DiscountTypeSchema,
    discountValue: z.number().int().min(1, 'مقدار تخفیف باید بزرگتر از صفر باشد'),
    productId: z.string().optional(),
    minWeightGrams: z.number().int().min(0).optional(),
    validFrom: OptionalJalaliDateStringSchema,
    validTo: OptionalJalaliDateStringSchema,
    maxDiscountAmount: z.number().int().min(0).optional(),
    isActive: z.boolean().default(true),
    allowStacking: z.boolean().default(false),
  })
  .refine(
    (data) => {
      if (data.type === 'user_code' && (!data.code || data.code.trim().length < 2)) {
        return false;
      }
      return true;
    },
    {
      message: 'وارد کردن کد تخفیف برای کوپن‌های دستی کاربر الزامی است (حداقل ۲ کاراکتر)',
      path: ['code'],
    },
  );

export const ValidateCouponItemSchema = z.object({
  weightGrams: z.number().int().min(500, 'حداقل وزن هر بسته ۵۰۰ گرم است.'),
  quantity: z.number().int().min(1, 'تعداد نامعتبر است.'),
  blend: z.string().min(1, 'ترکیب دانه‌ها الزامی است.'),
  grind: z.string().optional(),
});

export const ValidateCouponInputSchema = z.object({
  code: NormalizedStringSchema.pipe(z.string().min(1, 'کد تخفیف نمی‌تواند خالی باشد.')),
  phone: OptionalIranianPhoneSchema.nullable().optional(),
  productId: z.string().min(1, 'شناسه کالا الزامی است.'),
  items: z.array(ValidateCouponItemSchema).min(1).optional(),
  weightGrams: z.number().int().min(500, 'وزن انتخابی نامعتبر است.'),
  quantity: z.number().int().min(1, 'تعداد نامعتبر است.'),
  blend: z.string().min(1, 'ترکیب دانه‌ها الزامی است.'),
});

export const ValidatedCouponResultSchema = z.object({
  couponId: z.string(),
  code: z.string(),
  discountType: DiscountTypeSchema,
  discountValue: z.number().int(),
  discountAmount: z.number().int(),
  finalPrice: z.number().int(),
  directDiscountAmount: z.number().int(),
  conditionalDiscountAmount: z.number().int(),
});

export const AdvancedPriceMetricsSchema = z.object({
  basePrice: z.number().int(),
  directDiscountAmount: z.number().int(),
  conditionalDiscountAmount: z.number().int(),
  userCouponDiscountAmount: z.number().int(),
  finalPrice: z.number().int(),
});

export type CouponType = z.infer<typeof CouponTypeSchema>;
export type DiscountType = z.infer<typeof DiscountTypeSchema>;
export type PublicCouponDto = z.infer<typeof PublicCouponDtoSchema>;
export type AdminCouponDto = z.infer<typeof AdminCouponDtoSchema>;
export type EvaluableCoupon = z.infer<typeof EvaluableCouponSchema>;
export type CreateCouponInput = z.infer<typeof CreateCouponInputSchema>;
export type ValidateCouponInput = z.infer<typeof ValidateCouponInputSchema>;
export type ValidatedCouponResult = z.infer<typeof ValidatedCouponResultSchema>;
export type AdvancedPriceMetrics = z.infer<typeof AdvancedPriceMetricsSchema>;
