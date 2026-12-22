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

  enforceRateLimit(event, {
    prefix: 'order_post_ip',
    maxAttempts: 15,
    windowMs: 10 * 60 * 1000,
  });
  enforceRateLimit(event, {
    prefix: 'order_post_pair',
    identifier: cleanPhone,
    maxAttempts: 5,
    windowMs: 10 * 60 * 1000,
  });

  if (!isAuthenticated) {
    if (!payload.otp) {
      throw createError({
        statusCode: 400,
        statusMessage: 'ورود کد تایید پیامکی برای ثبت سفارش الزامی است.',
      });
    }

    const isOtpValid = await verifyAndConsumeOtpCode(
      cleanPhone,
      payload.otp,
      getClientIp(event),
    );
    if (!isOtpValid) {
      throw createError({
        statusCode: 401,
        statusMessage:
          'کد تایید وارد شده اشتباه یا زمان اعتبار آن به پایان رسیده است.',
      });
    }
  }

  const idempotencyKey =
    payload.idempotencyKey?.trim() ||
    getRequestHeader(event, 'idempotency-key')?.trim() ||
    null;

  if (idempotencyKey) {
    const existingOrder = await db.query.orders.findFirst({
      where: and(
        eq(orders.idempotencyKey, idempotencyKey),
        eq(orders.customerPhone, cleanPhone),
      ),
      with: { orderItems: true },
    });

    if (existingOrder) {
      setUserSessionCookie(event, cleanPhone);
      const authStatus = await resolveGlobalStatusBarData(event, {
        forceUserPhone: cleanPhone,
      });
      return {
        success: true,
        order: toOrderDto(existingOrder, existingOrder.orderItems),
        authStatus,
      };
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

  const allowedGrinds = new Set(siteContent.product.grinds.map((g) => g.value));
  for (const item of normalizedItems) {
    if (!findBlendProfile(item.blend, siteContent.product.blends)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'ترکیب دانه انتخاب‌شده نامعتبر است.',
      });
    }
    if (!allowedGrinds.has(item.grind)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'نوع آسیاب انتخاب‌شده نامعتبر است.',
      });
    }
  }

  const totalWeightNeeded = normalizedItems.reduce(
    (sum, item) => sum + item.weightGrams * item.quantity,
    0,
  );
  const serverTodayStr = getTehranTodayString();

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

    if (!pricingRow) {
      throw createError({
        statusCode: 500,
        statusMessage:
          'اطلاعات قیمت‌گذاری محصول در سیستم یافت نشد. لطفاً با پشتیبانی تماس بگیرید.',
      });
    }

    // ۲. بررسی دقیق کوپن در صورت ارسال
    let matchedCoupon: typeof coupons.$inferSelect | null = null;
    if (payload.appliedCouponCode) {
      const cleanCode = payload.appliedCouponCode.trim().toUpperCase();
      const [couponRow] = await tx
        .select()
        .from(coupons)
        .where(and(eq(coupons.code, cleanCode), isNull(coupons.deletedAt)))
        .limit(1);

      if (!couponRow || !couponRow.isActive) {
        throw createError({
          statusCode: 400,
          statusMessage: 'کد تخفیف وارد شده معتبر نیست یا غیرفعال شده است.',
        });
      }

      if (couponRow.type !== 'user_code') {
        throw createError({
          statusCode: 400,
          statusMessage: 'این کد به عنوان تخفیف سیستمی و خودکار اعمال می‌گردد.',
        });
      }

      if (!isCouponDateWithinRange(couponRow, serverTodayStr)) {
        throw createError({
          statusCode: 400,
          statusMessage: 'این کد تخفیف منقضی شده یا هنوز فعال نشده است.',
        });
      }

      if (couponRow.productId && couponRow.productId !== payload.productId) {
        throw createError({
          statusCode: 400,
          statusMessage: 'این کد تخفیف برای محصول انتخابی شما معتبر نیست.',
        });
      }

      if (
        couponRow.minWeightGrams &&
        totalWeightNeeded < couponRow.minWeightGrams
      ) {
        throw createError({
          statusCode: 400,
          statusMessage: `حداقل وزن خرید برای استفاده از این کد تخفیف ${formatPersianNumber(couponRow.minWeightGrams)} گرم است.`,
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
    const pricingObj = {
      pricePerKgArabica: pricingRow.pricePerKgArabica,
      pricePerKgRobusta: pricingRow.pricePerKgRobusta,
    };

    const pricingBreakdown = calculateMultiItemPriceMetrics({
      productId: payload.productId,
      pricing: pricingObj,
      items: normalizedItems,
      blendsList: siteContent.product.blends,
      activeCoupons: activeAdminCoupons,
      appliedUserCouponCode: payload.appliedCouponCode,
      userPhone: cleanPhone,
      serverTodayStr,
    });

    // ۴. جلوگیری از ثبت خاموش سفارش بدون اعمال کوپن درخواستی و ثبت اتمیک مصرف
    if (matchedCoupon) {
      if (pricingBreakdown.userCouponDiscountAmount <= 0) {
        throw createError({
          statusCode: 400,
          statusMessage:
            'کد تخفیف واردشده روی سبد فعلی شما قابل اعمال نیست (یا تخفیف مستقیم فروشگاه بیشتر/مساوی آن است).',
        });
      }

      const [usageInserted] = await tx
        .insert(couponUsages)
        .values({
          id: generateId('cpu'),
          couponId: matchedCoupon.id,
          phone: cleanPhone,
        })
        .onConflictDoNothing()
        .returning();

      if (!usageInserted) {
        throw createError({
          statusCode: 400,
          statusMessage:
            'تراکنش مسدود شد: این کد تخفیف قبلاً توسط شما استفاده شده است.',
        });
      }
    }

    // ۵. ایجاد کاربر جدید بدون بازنویسی بی‌صدای نام و آدرس کاربران قبلی
    const rawCleanAddress = payload.customerAddress.trim();
    const [existingUser] = await tx
      .select()
      .from(users)
      .where(eq(users.phone, cleanPhone))
      .limit(1);

    let userRow = existingUser;
    if (!userRow) {
      const [insertedUser] = await tx
        .insert(users)
        .values({
          id: generateId('usr'),
          phone: cleanPhone,
          name: payload.customerName,
          address: rawCleanAddress,
        })
        .onConflictDoNothing()
        .returning();

      userRow = insertedUser;
      if (!userRow) {
        const [refetched] = await tx
          .select()
          .from(users)
          .where(eq(users.phone, cleanPhone))
          .limit(1);
        userRow = refetched;
      }
    } else if (!userRow.address && rawCleanAddress) {
      const [updatedUser] = await tx
        .update(users)
        .set({ address: rawCleanAddress })
        .where(eq(users.id, userRow.id))
        .returning();
      if (updatedUser) userRow = updatedUser;
    }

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
    const secureOrderId = `ORD-${crypto.randomInt(100000000000, 1000000000000)}`;

    const effectivePaymentMethod =
      payload.destination === 'other' ? 'online' : payload.paymentMethod;
    const initialPaymentStatus: PaymentStatus =
      effectivePaymentMethod === 'cod' ? 'cod' : 'unpaid';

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
        paymentStatus: initialPaymentStatus,
        idempotencyKey,
        postalCode: payload.postalCode?.trim() || null,
        customerName: payload.customerName,
        customerPhone: cleanPhone,
        customerAddress: rawCleanAddress,
        status: 'unreviewed',
      })
      .returning();

    const lineBases = normalizedItems.map((item) => {
      const itemProfile = findBlendProfile(
        item.blend,
        siteContent.product.blends,
      )!;
      const itemPricePerKg =
        pricingObj.pricePerKgArabica * (itemProfile.arabica / 100) +
        pricingObj.pricePerKgRobusta * (itemProfile.robusta / 100);
      return Math.round((itemPricePerKg * item.weightGrams * item.quantity) / 1000);
    });
    const baseSum = lineBases.reduce((sum, val) => sum + val, 0);
    let allocatedTotal = 0;

    const itemValues = normalizedItems.map((item, idx) => {
      const isLast = idx === normalizedItems.length - 1;
      const targetLineTotal =
        baseSum > 0
          ? isLast
            ? Math.max(0, pricingBreakdown.finalPrice - allocatedTotal)
            : Math.round(
                (pricingBreakdown.finalPrice * (lineBases[idx] ?? 0)) / baseSum,
              )
          : 0;
      allocatedTotal += targetLineTotal;
      const unitPrice = Math.max(0, Math.round(targetLineTotal / item.quantity));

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
  const authStatus = await resolveGlobalStatusBarData(event, {
    forceUserPhone: cleanPhone,
  });

  return {
    success: true,
    order: createdOrderDto,
    authStatus,
  };
});
