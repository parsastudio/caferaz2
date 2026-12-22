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
  const pricedLineInputs = normalizedItems.map((item) => {
    const profile = findBlendProfile(item.blend, siteContent.product.blends)!;
    const pct = normalizeBlendPercentages(profile.arabica, profile.robusta);
    return {
      item,
      arabicaPct: pct.arabicaPct,
      robustaPct: pct.robustaPct,
    };
  });
  const totalBeanNeed = aggregateBeanRequirements(
    pricedLineInputs.map((entry) => ({
      weightGrams: entry.item.weightGrams,
      quantity: entry.item.quantity,
      arabicaPct: entry.arabicaPct,
      robustaPct: entry.robustaPct,
    })),
  );
  const serverTodayStr = getTehranTodayString();

  // اجرای کل فرآیند کسر موجودی، بررسی کوپن و ثبت سفارش در یک تراکنش اتمیک (اصول قرمز ۳ و ۴)
  const createdOrderDto = await db.transaction(async (tx) => {
    // ۱. کسر اتمیک موجودی تفکیک‌شده عربیکا و روبوستا با شرط گارد در WHERE
    const updatedProducts = await tx
      .update(products)
      .set({
        stockArabicaGrams: sql`${products.stockArabicaGrams} - ${totalBeanNeed.arabicaGrams}`,
        stockRobustaGrams: sql`${products.stockRobustaGrams} - ${totalBeanNeed.robustaGrams}`,
      })
      .where(
        and(
          eq(products.id, payload.productId),
          isNull(products.deletedAt),
          eq(products.isActive, true),
          gte(products.stockArabicaGrams, totalBeanNeed.arabicaGrams),
          gte(products.stockRobustaGrams, totalBeanNeed.robustaGrams),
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
    const matchedCoupon = payload.appliedCouponCode
      ? await validateUserCouponForOrder({
          executor: tx,
          code: payload.appliedCouponCode,
          productId: payload.productId,
          totalWeightGrams: totalWeightNeeded,
          serverTodayStr,
        })
      : null;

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

    const pricingBreakdown = calculateCartPriceMetrics({
      pricing: pricingObj,
      lines: pricedLineInputs.map((entry) => ({
        itemType: 'custom_blend' as const,
        sectionId: productRow.sectionId,
        productId: payload.productId,
        weightGrams: entry.item.weightGrams,
        quantity: entry.item.quantity,
        arabicaPct: entry.arabicaPct,
        robustaPct: entry.robustaPct,
      })),
      activeCoupons: activeAdminCoupons,
      appliedUserCouponCode: payload.appliedCouponCode,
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

    // ۶. محاسبه کرایه ارسال ثابت (تهران / سایر شهرها) از دیتابیس
    const { tehranDeliveryFee, otherCitiesDeliveryFee } =
      await getShippingOptionsFromDb(tx);

    const { shippingFee } = calculateOrderShippingFee({
      destination: payload.destination,
      tehranDeliveryFee,
      otherCitiesDeliveryFee,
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

    const lineBases = pricedLineInputs.map(
      (entry) =>
        calculateCustomBlendLinePrice({
          pricing: pricingObj,
          weightGrams: entry.item.weightGrams,
          quantity: entry.item.quantity,
          arabicaPct: entry.arabicaPct,
          robustaPct: entry.robustaPct,
        }).lineBasePrice,
    );
    const allocatedLineTotals = allocateFinalPriceAcrossLines(
      lineBases,
      pricingBreakdown.finalPrice,
    );

    const itemValues = pricedLineInputs.map((entry, idx) => {
      const lineTotal = allocatedLineTotals[idx] ?? 0;
      const unitPrice = Math.max(0, Math.round(lineTotal / entry.item.quantity));

      return {
        id: generateId('item'),
        orderId: secureOrderId,
        itemType: 'custom_blend' as const,
        sectionId: productRow.sectionId,
        productId: payload.productId,
        catalogItemId: null,
        itemTitle: productRow.name,
        unitLabel: `${formatPersianNumber(entry.item.weightGrams)} گرم`,
        weightGrams: entry.item.weightGrams,
        quantity: entry.item.quantity,
        blend: entry.item.blend,
        grind: entry.item.grind,
        arabicaPctSnapshot: entry.arabicaPct,
        robustaPctSnapshot: entry.robustaPct,
        unitPrice,
        lineTotal,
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
