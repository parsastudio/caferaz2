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

    const incomingLines = normalizeLegacyOrV2CartLines(input);
    const serverTodayStr = getTehranTodayString();

    const [siteContent, activeCouponsRows] = await Promise.all([
      getSiteContentFromDb(),
      db
        .select()
        .from(coupons)
        .where(and(isNull(coupons.deletedAt), eq(coupons.isActive, true))),
    ]);

    const resolvedCart = await resolveCartLinesForServer({
      executor: db,
      lines: incomingLines,
      siteContent,
      requireGrind: false,
    });

    const couponRow = await validateUserCouponForOrder({
      executor: db,
      code: cleanCode,
      productId: resolvedCart.primaryProductId ?? '',
      totalWeightGrams: resolvedCart.totalEspressoWeightGrams,
      phone: cleanPhone,
      serverTodayStr,
      checkUsage: true,
    });

    const pricingBreakdown = calculateCartPriceMetrics({
      pricing: resolvedCart.primaryPricing,
      lines: resolvedCart.lines.map((line) =>
        line.itemType === 'custom_blend'
          ? {
              itemType: 'custom_blend' as const,
              sectionId: line.sectionId,
              productId: line.productId,
              weightGrams: line.weightGrams,
              quantity: line.quantity,
              arabicaPct: line.arabicaPct,
              robustaPct: line.robustaPct,
            }
          : {
              itemType: 'standard_sku' as const,
              sectionId: line.sectionId,
              quantity: line.quantity,
              unitPrice: line.unitPrice,
            },
      ),
      activeCoupons: activeCouponsRows.map(toAdminCouponDto),
      appliedUserCouponCode: cleanCode,
      serverTodayStr,
    });

    if (pricingBreakdown.userCouponDiscountAmount <= 0) {
      throw createError({
        statusCode: 400,
        statusMessage:
          'امکان اعمال این کد روی سبد خرید شما وجود ندارد (ممکن است شرط مبلغ/وزن/بخش رعایت نشده باشد یا تخفیف مستقیم فروشگاه بیشتر باشد).',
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
