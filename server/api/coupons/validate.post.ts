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
    const totalWeightGrams = normalizedItems.reduce(
      (sum, item) => sum + item.weightGrams * item.quantity,
      0,
    );
    const serverTodayStr = getTehranTodayString();

    const couponRow = await validateUserCouponForOrder({
      executor: db,
      code: cleanCode,
      productId: input.productId,
      totalWeightGrams,
      phone: cleanPhone,
      serverTodayStr,
      checkUsage: true,
    });

    const [productRow] = await db
      .select({ id: products.id })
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

    for (const item of normalizedItems) {
      if (!findBlendProfile(item.blend, siteContent.product.blends)) {
        throw createError({
          statusCode: 400,
          statusMessage: 'ترکیب دانه انتخاب‌شده نامعتبر است.',
        });
      }
    }

    const pricingBreakdown = calculateCartPriceMetrics({
      pricing: {
        pricePerKgArabica: pricingRow.pricePerKgArabica,
        pricePerKgRobusta: pricingRow.pricePerKgRobusta,
      },
      lines: normalizedItems.map((item) => {
        const profile = findBlendProfile(
          item.blend,
          siteContent.product.blends,
        )!;
        const pct = normalizeBlendPercentages(profile.arabica, profile.robusta);
        return {
          itemType: 'custom_blend' as const,
          productId: input.productId,
          weightGrams: item.weightGrams,
          quantity: item.quantity,
          arabicaPct: pct.arabicaPct,
          robustaPct: pct.robustaPct,
        };
      }),
      activeCoupons: activeCouponsRows.map(toAdminCouponDto),
      appliedUserCouponCode: cleanCode,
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
