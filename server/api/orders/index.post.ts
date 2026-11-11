import crypto from 'node:crypto';
import { and, eq, gte, isNull, sql } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  const payload = await readValidatedBody(
    event,
    CreateOrderPayloadSchema,
    'اطلاعات سفارش معتبر نیست.',
  );
  const sessionPhone = getAuthenticatedUserPhone(event);
  const isAuthenticated = Boolean(sessionPhone);
  const cleanPhone = normalizePhone(
    isAuthenticated ? sessionPhone! : payload.customerPhone,
  );

  if (!isAuthenticated) {
    if (!payload.otp) {
      throw createError({
        statusCode: 400,
        statusMessage: 'ورود کد تایید پیامکی برای ثبت سفارش الزامی است.',
      });
    }

    const isOtpValid = await verifyAndConsumeOtpCode(cleanPhone, payload.otp);
    if (!isOtpValid) {
      throw createError({
        statusCode: 401,
        statusMessage:
          'کد تایید وارد شده اشتباه یا زمان اعتبار آن به پایان رسیده است.',
      });
    }
  }

  const siteContent = await getSiteContentFromDb();
  const normalizedItems =
    payload.items && payload.items.length > 0
      ? payload.items
      : [
          {
            weightGrams: payload.weightGrams,
            quantity: payload.quantity,
            blend: payload.blend,
            grind: payload.grind,
          },
        ];

  const totalWeightNeeded = normalizedItems.reduce(
    (sum, item) => sum + item.weightGrams * item.quantity,
    0,
  );

  // اجرای کل فرآیند کسر موجودی، بررسی کوپن و ثبت سفارش در یک تراکنش اتمیک (اصول قرمز ۳ و ۴)
  const createdOrderDto = await db.transaction(async (tx) => {
    // ۱. کسر اتمیک موجودی انبار با شرط گارد stock_grams >= totalWeightNeeded
    const updatedProducts = await tx
      .update(products)
      .set({
        stockGrams: sql`${products.stockGrams} - ${totalWeightNeeded}`,
      })
      .where(
        and(
          eq(products.id, payload.productId),
          isNull(products.deletedAt),
          eq(products.isActive, true),
          gte(products.stockGrams, totalWeightNeeded),
        ),
      )
      .returning();

    const productRow = updatedProducts[0];
    if (!productRow) {
      throw createError({
        statusCode: 400,
        statusMessage:
          'موجودی فیزیکی انبار برای ثبت این مقدار سفارش کافی نیست یا محصول غیرفعال شده است.',
      });
    }

    const [pricingRow] = await tx
      .select()
      .from(pricing)
      .where(eq(pricing.productId, productRow.id))
      .limit(1);

    // ۲. بررسی و قفل کوپن در صورت وجود
    let matchedCoupon: typeof coupons.$inferSelect | null = null;
    if (payload.appliedCouponCode) {
      const cleanCode = payload.appliedCouponCode.trim().toUpperCase();
      const [couponRow] = await tx
        .select()
        .from(coupons)
        .where(eq(coupons.code, cleanCode))
        .limit(1);

      if (!couponRow || !couponRow.isActive || couponRow.deletedAt) {
        throw createError({
          statusCode: 400,
          statusMessage: 'کد تخفیف وارد شده معتبر نیست یا منقضی شده است.',
        });
      }

      if (
        couponRow.productId &&
        couponRow.productId !== payload.productId
      ) {
        throw createError({
          statusCode: 400,
          statusMessage: 'این کد تخفیف برای محصول انتخابی شما معتبر نیست.',
        });
      }

      const [existingUsage] = await tx
        .select()
        .from(couponUsages)
        .where(
          and(
            eq(couponUsages.couponId, couponRow.id),
            eq(couponUsages.phone, cleanPhone),
          ),
        )
        .limit(1);

      if (existingUsage) {
        throw createError({
          statusCode: 400,
          statusMessage:
            'تراکنش مسدود شد: این کد تخفیف قبلاً توسط شما استفاده شده است.',
        });
      }

      matchedCoupon = couponRow;
    }

    // ۳. محاسبه مجدد قیمت روی سرور (Server-Side Truth - اصل قرمز ۳)
    const activeCouponsRows = await tx
      .select()
      .from(coupons)
      .where(and(isNull(coupons.deletedAt), eq(coupons.isActive, true)));

    const activeAdminCoupons = activeCouponsRows.map(toAdminCouponDto);
    const pricingObj = pricingRow
      ? {
          pricePerKgArabica: pricingRow.pricePerKgArabica,
          pricePerKgRobusta: pricingRow.pricePerKgRobusta,
        }
      : null;

    const pricingBreakdown = calculateMultiItemPriceMetrics({
      productId: payload.productId,
      pricing: pricingObj,
      items: normalizedItems,
      blendsList: siteContent.product.blends,
      activeCoupons: activeAdminCoupons,
      appliedUserCouponCode: payload.appliedCouponCode,
      userPhone: cleanPhone,
    });

    // ۴. ثبت مصرف کوپن در صورت اعمال شدن
    if (matchedCoupon && pricingBreakdown.userCouponDiscountAmount > 0) {
      await tx.insert(couponUsages).values({
        id: generateId('cpu'),
        couponId: matchedCoupon.id,
        phone: cleanPhone,
      });
    }

    // ۵. ایجاد یا بروزرسانی رکورد کاربر
    const rawCleanAddress = payload.customerAddress.trim();
    const [userRow] = await tx
      .insert(users)
      .values({
        id: generateId('usr'),
        phone: cleanPhone,
        name: payload.customerName,
        address: rawCleanAddress,
      })
      .onConflictDoUpdate({
        target: users.phone,
        set: {
          name: payload.customerName,
          address: rawCleanAddress,
        },
      })
      .returning();

    // ۶. محاسبه کرایه ارسال و بررسی ارسال رایگان حجمی از دیتابیس
    const [
      tehranDeliveryFee,
      otherCitiesDeliveryFee,
      freeShippingMinWeightGrams,
    ] = await Promise.all([
      getTehranDeliveryFeeFromDb(tx),
      getOtherCitiesDeliveryFeeFromDb(tx),
      getFreeShippingMinWeightGramsFromDb(tx),
    ]);

    const { shippingFee } = calculateOrderShippingFee({
      destination: payload.destination,
      totalWeightGrams: totalWeightNeeded,
      tehranDeliveryFee,
      otherCitiesDeliveryFee,
      freeShippingMinWeightGrams,
    });

    const totalOrderFinalPrice = pricingBreakdown.finalPrice + shippingFee;
    const discountRatio =
      pricingBreakdown.basePrice > 0
        ? pricingBreakdown.finalPrice / pricingBreakdown.basePrice
        : 1;

    const secureOrderId = `ORD-${crypto.randomInt(100000000000, 1000000000000)}`;

    const effectivePaymentMethod =
      payload.destination === 'other' ? 'online' : payload.paymentMethod;

    const [insertedOrder] = await tx
      .insert(orders)
      .values({
        id: secureOrderId,
        userId: userRow?.id ?? null,
        couponId:
          matchedCoupon && pricingBreakdown.userCouponDiscountAmount > 0
            ? matchedCoupon.id
            : null,
        finalPrice: totalOrderFinalPrice,
        shippingFee,
        destination: payload.destination,
        tehranZone: null,
        paymentMethod: effectivePaymentMethod,
        postalCode: payload.postalCode?.trim() || null,
        customerName: payload.customerName,
        customerPhone: cleanPhone,
        customerAddress: rawCleanAddress,
        status: 'unreviewed',
      })
      .returning();

    const itemValues = normalizedItems.map((item) => {
      const itemProfile = getBlendProfile(
        item.blend,
        siteContent.product.blends,
      );
      const itemPricePerKg =
        (pricingObj?.pricePerKgArabica ??
          DEFAULT_PRODUCT_PRICING.pricePerKgArabica) *
          (itemProfile.arabica / 100) +
        (pricingObj?.pricePerKgRobusta ??
          DEFAULT_PRODUCT_PRICING.pricePerKgRobusta) *
          (itemProfile.robusta / 100);
      const singlePackBase = Math.round(
        (itemPricePerKg * item.weightGrams) / 1000,
      );
      const unitPrice = Math.round(singlePackBase * discountRatio);

      return {
        id: generateId('item'),
        orderId: secureOrderId,
        productId: payload.productId,
        weightGrams: item.weightGrams,
        quantity: item.quantity,
        blend: item.blend,
        grind: item.grind,
        price: unitPrice,
      };
    });

    const insertedItems = await tx
      .insert(orderItems)
      .values(itemValues)
      .returning();

    return toOrderDto(insertedOrder!, insertedItems);
  });

  setUserSessionCookie(event, cleanPhone);
  const authStatus = await resolveGlobalStatusBarData(event);

  return {
    success: true,
    order: createdOrderDto,
    authStatus,
  };
});
