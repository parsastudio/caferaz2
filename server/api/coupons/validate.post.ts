import { and, eq, isNull } from 'drizzle-orm';
import { createError, readBody } from 'h3';
import { db } from '../../db';
import { coupons, couponUsages, pricing, products } from '../../db/schema';
import { getAuthenticatedUserPhone } from '../../utils/session';
import { getSiteContentFromDb } from '../../utils/options-repository';
import { toAdminCouponDto } from '../../utils/dto-mappers';
import {
  ValidateCouponInputSchema,
  type ValidatedCouponResult,
} from '~/domain/coupon.schema';
import {
  calculateAdvancedPriceMetrics,
  getBlendProfile,
} from '~/core/pricing-engine';
import { normalizePhone } from '~/core/normalizers';

export default defineEventHandler(
  async (event): Promise<ValidatedCouponResult> => {
    const body = await readBody(event);
    const parsed = ValidateCouponInputSchema.safeParse(body);

    if (!parsed.success) {
      throw createError({
        statusCode: 400,
        statusMessage:
          parsed.error.issues[0]?.message || 'اطلاعات کد تخفیف ناقص است.',
      });
    }

    const cleanCode = parsed.data.code.trim().toUpperCase();
    const sessionPhone = getAuthenticatedUserPhone(event);
    const cleanPhone = sessionPhone
      ? normalizePhone(sessionPhone)
      : parsed.data.phone
        ? normalizePhone(parsed.data.phone)
        : null;

    const [couponRow] = await db
      .select()
      .from(coupons)
      .where(and(eq(coupons.code, cleanCode), isNull(coupons.deletedAt)))
      .limit(1);

    if (!couponRow || !couponRow.isActive) {
      throw createError({
        statusCode: 400,
        statusMessage: 'کد تخفیف وارد شده معتبر نیست.',
      });
    }

    if (couponRow.type !== 'user_code') {
      throw createError({
        statusCode: 400,
        statusMessage:
          'این کد به عنوان تخفیف سیستمی و خودکار اعمال می‌گردد.',
      });
    }

    if (
      couponRow.productId &&
      couponRow.productId !== parsed.data.productId
    ) {
      throw createError({
        statusCode: 400,
        statusMessage:
          'این کد تخفیف برای محصول انتخابی شما تعریف نشده است.',
      });
    }

    if (cleanPhone) {
      const [usageRow] = await db
        .select()
        .from(couponUsages)
        .where(
          and(
            eq(couponUsages.couponId, couponRow.id),
            eq(couponUsages.phone, cleanPhone),
          ),
        )
        .limit(1);

      if (usageRow) {
        throw createError({
          statusCode: 400,
          statusMessage: 'شما قبلاً از این کد تخفیف استفاده کرده‌اید.',
        });
      }
    }

    const [productRow] = await db
      .select()
      .from(products)
      .where(
        and(
          eq(products.id, parsed.data.productId),
          isNull(products.deletedAt),
          eq(products.isActive, true),
        ),
      )
      .limit(1);

    if (!productRow) {
      throw createError({
        statusCode: 404,
        statusMessage: 'محصول مورد نظر یافت نشد.',
      });
    }

    const [pricingRows, siteContent, activeCouponsRows] = await Promise.all([
      db
        .select()
        .from(pricing)
        .where(eq(pricing.productId, productRow.id))
        .limit(1),
      getSiteContentFromDb(),
      db
        .select()
        .from(coupons)
        .where(and(isNull(coupons.deletedAt), eq(coupons.isActive, true))),
    ]);

    const blendProfile = getBlendProfile(
      parsed.data.blend,
      siteContent.product.blends,
    );

    const pricingBreakdown = calculateAdvancedPriceMetrics({
      productId: parsed.data.productId,
      pricing: pricingRows[0]
        ? {
            pricePerKgArabica: pricingRows[0].pricePerKgArabica,
            pricePerKgRobusta: pricingRows[0].pricePerKgRobusta,
          }
        : null,
      blendProfile,
      weightGrams: parsed.data.weightGrams,
      quantity: parsed.data.quantity,
      activeCoupons: activeCouponsRows.map(toAdminCouponDto),
      appliedUserCouponCode: cleanCode,
      userPhone: cleanPhone,
      couponUsages: [],
    });

    if (pricingBreakdown.userCouponDiscountAmount <= 0) {
      throw createError({
        statusCode: 400,
        statusMessage:
          'امکان اعمال این کد روی سبد خرید شما وجود ندارد (یا تخفیف مستقیم فروشگاه بیشتر است).',
      });
    }

    return {
      couponId: couponRow.id,
      code: couponRow.code,
      discountType: couponRow.discountType,
      discountValue: couponRow.discountValue,
      discountAmount: pricingBreakdown.userCouponDiscountAmount,
      finalPrice: pricingBreakdown.finalPrice,
      directDiscountAmount: pricingBreakdown.directDiscountAmount,
      conditionalDiscountAmount: pricingBreakdown.conditionalDiscountAmount,
    };
  },
);
