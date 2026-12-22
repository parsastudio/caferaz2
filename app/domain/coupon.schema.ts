import { z } from 'zod';
import {
  NormalizedStringSchema,
  OptionalIranianPhoneSchema,
  OptionalJalaliDateStringSchema,
} from './shared.schema';
import { parseJalaliString } from '../core/jalali';

export const CouponTypeSchema = z.enum(['product_direct', 'conditional', 'user_code']);
export const DiscountTypeSchema = z.enum(['percentage', 'fixed']);
export const CouponScopeSchema = z.enum(['all', 'espresso', 'section']);

/**
 * DTO عمومی کوپن‌ها برای کلاینت (صرفاً شامل تخفیف‌های اتوماتیک بدون افشای کدهای مخفی user_code)
 */
export const PublicCouponDtoSchema = z.object({
  id: z.string(),
  type: z.enum(['product_direct', 'conditional']),
  scope: CouponScopeSchema.default('all'),
  discountType: DiscountTypeSchema,
  discountValue: z.number().int().min(1),
  productId: z.string().optional(),
  sectionId: z.string().optional(),
  minWeightGrams: z.number().int().optional(),
  minOrderAmount: z.number().int().optional(),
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
  scope: CouponScopeSchema.default('all'),
  discountType: DiscountTypeSchema,
  discountValue: z.number().int().min(1),
  productId: z.string().optional(),
  sectionId: z.string().optional(),
  minWeightGrams: z.number().int().optional(),
  minOrderAmount: z.number().int().optional(),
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

const COUPON_CODE_REGEX = /^[A-Za-z0-9_-]{2,40}$/;
const MAX_COUPON_AMOUNT = 2_000_000_000;

export const CreateCouponInputSchema = z
  .object({
    code: NormalizedStringSchema.optional(),
    type: CouponTypeSchema,
    scope: CouponScopeSchema.default('all'),
    discountType: DiscountTypeSchema,
    discountValue: z
      .number()
      .int()
      .min(1, 'مقدار تخفیف باید بزرگتر از صفر باشد')
      .max(MAX_COUPON_AMOUNT, 'مقدار تخفیف بیش از حد مجاز است'),
    productId: z.string().optional(),
    sectionId: z.string().optional(),
    minWeightGrams: z.number().int().min(0).max(MAX_COUPON_AMOUNT).optional(),
    minOrderAmount: z.number().int().min(0).max(MAX_COUPON_AMOUNT).optional(),
    validFrom: OptionalJalaliDateStringSchema,
    validTo: OptionalJalaliDateStringSchema,
    maxDiscountAmount: z.number().int().min(0).max(MAX_COUPON_AMOUNT).optional(),
    isActive: z.boolean().default(true),
    allowStacking: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    const cleanCode = data.code?.trim() || '';
    if (data.type === 'user_code' && cleanCode.length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'وارد کردن کد تخفیف برای کوپن‌های دستی کاربر الزامی است (حداقل ۲ کاراکتر)',
        path: ['code'],
      });
    } else if (cleanCode && !COUPON_CODE_REGEX.test(cleanCode)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'کد تخفیف فقط می‌تواند شامل حروف انگلیسی، عدد، خط تیره و زیرخط باشد.',
        path: ['code'],
      });
    }

    if (data.scope === 'section' && !data.sectionId?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'برای کوپن اختصاصی بخش، انتخاب بخش هدف الزامی است.',
        path: ['sectionId'],
      });
    }

    if (data.discountType === 'percentage' && data.discountValue > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'درصد تخفیف نمی‌تواند بیشتر از ۱۰۰ باشد.',
        path: ['discountValue'],
      });
    }

    if (data.validFrom?.trim() && data.validTo?.trim()) {
      const from = parseJalaliString(data.validFrom);
      const to = parseJalaliString(data.validTo);
      if (from && to) {
        const fromKey = from.gy * 10000 + from.gm * 100 + from.gd;
        const toKey = to.gy * 10000 + to.gm * 100 + to.gd;
        if (fromKey > toKey) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'تاریخ شروع اعتبار نمی‌تواند بعد از تاریخ پایان اعتبار باشد.',
            path: ['validTo'],
          });
        }
      }
    }
  });

export const ValidateCouponItemSchema = z.object({
  weightGrams: z.number().int().min(500, 'حداقل وزن هر بسته ۵۰۰ گرم است.').max(50_000),
  quantity: z.number().int().min(1, 'تعداد نامعتبر است.').max(500),
  blend: z.string().min(1, 'ترکیب دانه‌ها الزامی است.'),
  grind: z.string().optional(),
});

export const ValidateCouponCartLineSchema = z.discriminatedUnion('itemType', [
  z.object({
    itemType: z.literal('custom_blend'),
    productId: z.string().min(1),
    blendOptionId: z.string().min(1).optional(),
    weightGrams: z.number().int().min(100).max(50_000),
    quantity: z.number().int().min(1).max(500),
    blend: z.string().min(1).optional(),
  }),
  z.object({
    itemType: z.literal('standard_sku'),
    catalogItemId: z.string().min(1),
    quantity: z.number().int().min(1).max(500),
  }),
]);

export const ValidateCouponInputSchema = z.object({
  code: NormalizedStringSchema.pipe(
    z.string().min(1, 'کد تخفیف نمی‌تواند خالی باشد.').max(40),
  ),
  phone: OptionalIranianPhoneSchema.nullable().optional(),
  cartItems: z.array(ValidateCouponCartLineSchema).min(1).max(40).optional(),
  productId: z.string().min(1).optional(),
  items: z
    .array(ValidateCouponItemSchema)
    .min(1)
    .max(20, 'حداکثر ۲۰ بسته در هر سفارش مجاز است.')
    .optional(),
  weightGrams: z.number().int().min(100).max(50_000).optional(),
  quantity: z.number().int().min(1).max(500).optional(),
  blend: z.string().min(1).optional(),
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
export type CouponScope = z.infer<typeof CouponScopeSchema>;
export type PublicCouponDto = z.infer<typeof PublicCouponDtoSchema>;
export type AdminCouponDto = z.infer<typeof AdminCouponDtoSchema>;
export type EvaluableCoupon = z.infer<typeof EvaluableCouponSchema>;
export type CreateCouponInput = z.infer<typeof CreateCouponInputSchema>;
export type ValidateCouponInput = z.infer<typeof ValidateCouponInputSchema>;
export type ValidatedCouponResult = z.infer<typeof ValidatedCouponResultSchema>;
export type AdvancedPriceMetrics = z.infer<typeof AdvancedPriceMetricsSchema>;
