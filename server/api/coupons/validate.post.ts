import { and, eq, isNull } from 'drizzle-orm';

export default defineEventHandler(
  async (event): Promise<ValidatedCouponResult> => {
    enforceRateLimit(event, {
      prefix: 'coupon_validate',
      maxAttempts: 15,
      windowMs: 10 * 60 * 1000,
    });

    const input = await readValidatedBody(
      event,
      ValidateCouponInputSchema,
      'اطلاعات کد تخفیف ناقص است.',
    );

    const cleanCode = input.code.trim().toUpperCase();
    const sessionPhone = getAuthenticatedUserPhone(event);
    const cleanPhone = sessionPhone
      ? normalizePhone(sessionPhone)
      : input.phone
        ? normalizePhone(input.phone)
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
      couponRow.productId !== input.productId
    ) {
      throw createError({
        statusCode: 400,
        statusMessage:
          'این کد تخفیف برای محصول انتخابی شما تعریف نشده است.',
      });
    }

    const serverTodayStr = getTehranTodayString();
    if (!isCouponDateWithinRange(couponRow, serverTodayStr)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'این کد تخفیف منقضی شده یا هنوز فعال نشده است.',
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
          eq(products.id, input.productId),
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

    const pricingRow = pricingRows[0];
    if (!pricingRow) {
      throw createError({
        statusCode: 500,
        statusMessage: 'اطلاعات قیمت‌گذاری محصول یافت نشد.',
      });
    }

    const normalizedItems =
      input.items && input.items.length > 0
        ? input.items
        : [
            {
              weightGrams: input.weightGrams,
              quantity: input.quantity,
              blend: input.blend,
            },
          ];

    for (const item of normalizedItems) {
      if (!findBlendProfile(item.blend, siteContent.product.blends)) {
        throw createError({
          statusCode: 400,
          statusMessage: 'ترکیب دانه انتخاب‌شده نامعتبر است.',
        });
      }
    }

    const totalWeightGrams = normalizedItems.reduce(
      (sum, item) => sum + item.weightGrams * item.quantity,
      0,
    );
    if (couponRow.minWeightGrams && totalWeightGrams < couponRow.minWeightGrams) {
      throw createError({
        statusCode: 400,
        statusMessage: `حداقل وزن خرید برای استفاده از این کد تخفیف ${formatPersianNumber(couponRow.minWeightGrams)} گرم است.`,
      });
    }

    const pricingBreakdown = calculateMultiItemPriceMetrics({
      productId: input.productId,
      pricing: {
        pricePerKgArabica: pricingRow.pricePerKgArabica,
        pricePerKgRobusta: pricingRow.pricePerKgRobusta,
      },
      items: normalizedItems,
      blendsList: siteContent.product.blends,
      activeCoupons: activeCouponsRows.map(toAdminCouponDto),
      appliedUserCouponCode: cleanCode,
      userPhone: cleanPhone,
      serverTodayStr,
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
