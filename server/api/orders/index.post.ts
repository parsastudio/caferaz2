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
  const incomingLines = normalizeLegacyOrV2CartLines(payload);
  const serverTodayStr = getTehranTodayString();

  // اجرای کل فرآیند بررسی بخش‌ها، کسر اتمیک Deadlock-Safe موجودی، کوپن و ثبت سفارش در یک تراکنش
  const createdOrderDto = await db.transaction(async (tx) => {
    const resolvedCart = await resolveCartLinesForServer({
      executor: tx,
      lines: incomingLines,
      siteContent,
      requireGrind: true,
    });

    // ۱. تجمیع نیاز موجودی تمام آیتم‌ها
    const beansByProduct = new Map<
      string,
      { arabicaGrams: number; robustaGrams: number }
    >();
    const qtyByCatalogItem = new Map<string, { qty: number; trackStock: boolean; title: string }>();

    for (const line of resolvedCart.lines) {
      if (line.itemType === 'custom_blend') {
        const req = calculateBlendBeanRequirements(
          line.weightGrams,
          line.quantity,
          line.arabicaPct,
          line.robustaPct,
        );
        const cur = beansByProduct.get(line.productId) ?? {
          arabicaGrams: 0,
          robustaGrams: 0,
        };
        beansByProduct.set(line.productId, {
          arabicaGrams: cur.arabicaGrams + req.arabicaGrams,
          robustaGrams: cur.robustaGrams + req.robustaGrams,
        });
      } else {
        const cur = qtyByCatalogItem.get(line.catalogItemId);
        qtyByCatalogItem.set(line.catalogItemId, {
          qty: (cur?.qty ?? 0) + line.quantity,
          trackStock: line.trackStock,
          title: line.itemTitle,
        });
      }
    }

    // ۲. کسر اتمیک به ترتیب مرتب‌شده شناسه‌ها (Deadlock-Safe)
    const sortedProductIds = Array.from(beansByProduct.keys()).sort();
    for (const productId of sortedProductIds) {
      const need = beansByProduct.get(productId)!;
      const updated = await tx
        .update(products)
        .set({
          stockArabicaGrams: sql`${products.stockArabicaGrams} - ${need.arabicaGrams}`,
          stockRobustaGrams: sql`${products.stockRobustaGrams} - ${need.robustaGrams}`,
        })
        .where(
          and(
            eq(products.id, productId),
            isNull(products.deletedAt),
            eq(products.isActive, true),
            gte(products.stockArabicaGrams, need.arabicaGrams),
            gte(products.stockRobustaGrams, need.robustaGrams),
          ),
        )
        .returning({ id: products.id });

      if (updated.length === 0) {
        throw createError({
          statusCode: 400,
          statusMessage:
            'موجودی فیزیکی دانه عربیکا یا روبوستا برای ثبت این سفارش کافی نیست.',
        });
      }
    }

    const sortedCatalogIds = Array.from(qtyByCatalogItem.keys()).sort();
    for (const catalogItemId of sortedCatalogIds) {
      const entry = qtyByCatalogItem.get(catalogItemId)!;
      if (!entry.trackStock) continue;

      const updated = await tx
        .update(catalogItems)
        .set({
          stockCount: sql`${catalogItems.stockCount} - ${entry.qty}`,
        })
        .where(
          and(
            eq(catalogItems.id, catalogItemId),
            isNull(catalogItems.deletedAt),
            eq(catalogItems.isActive, true),
            gte(catalogItems.stockCount, entry.qty),
          ),
        )
        .returning({ id: catalogItems.id });

      if (updated.length === 0) {
        throw createError({
          statusCode: 400,
          statusMessage: `موجودی محصول «${entry.title}» برای تعداد انتخاب‌شده کافی نیست.`,
        });
      }
    }

    // ۳. بررسی دقیق کوپن در صورت ارسال
    const matchedCoupon = payload.appliedCouponCode
      ? await validateUserCouponForOrder({
          executor: tx,
          code: payload.appliedCouponCode,
          productId: resolvedCart.primaryProductId ?? '',
          totalWeightGrams: resolvedCart.totalEspressoWeightGrams,
          serverTodayStr,
        })
      : null;

    // ۴. محاسبه مجدد قیمت روی سرور (Server-Side Truth)
    const activeCouponsRows = await tx
      .select()
      .from(coupons)
      .where(and(isNull(coupons.deletedAt), eq(coupons.isActive, true)));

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
    const cleanBirthDate = payload.customerBirthDate?.trim() || null;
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
          birthDate: cleanBirthDate,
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
    } else if (
      (!userRow.address && rawCleanAddress) ||
      (!userRow.birthDate && cleanBirthDate)
    ) {
      const [updatedUser] = await tx
        .update(users)
        .set({
          address: userRow.address || rawCleanAddress,
          birthDate: userRow.birthDate || cleanBirthDate,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userRow.id))
        .returning();
      if (updatedUser) userRow = updatedUser;
    }

    // ۶. تعیین وضعیت ارسال (رایگان بالای سقف / پس‌کرایه تیپاکس) از دیتابیس
    const shippingConfig = await getShippingOptionsFromDb(tx);
    const shippingResolution = resolveOrderShipping({
      orderSubtotal: pricingBreakdown.finalPrice,
      freeShippingEnabled: shippingConfig.freeShippingEnabled,
      freeShippingMinAmount: shippingConfig.freeShippingMinAmount,
    });

    const totalOrderFinalPrice = pricingBreakdown.finalPrice;
    const secureOrderId = `ORD-${crypto.randomInt(100000000000, 1000000000000)}`;

    const effectivePaymentMethod =
      payload.destination === 'other' ? 'online' : payload.paymentMethod;
    const initialPaymentStatus: PaymentStatus =
      effectivePaymentMethod === 'cod' ? 'cod' : 'unpaid';

    const areaSnapshot =
      payload.destination === 'other'
        ? 'سایر شهرها (تیپاکس)'
        : 'تهران (تیپاکس)';
    const paymentSnapshot =
      effectivePaymentMethod === 'online'
        ? 'پرداخت آنلاین (در انتظار هماهنگی/تسویه)'
        : 'پرداخت مبلغ کالا در محل';
    const postalSnapshot = payload.postalCode?.trim()
      ? ` | کد پستی: ${payload.postalCode.trim()}`
      : '';
    const storedOrderAddress = `[${areaSnapshot} | هزینه ارسال: ${shippingResolution.shippingLabel} | ${paymentSnapshot}] ${rawCleanAddress}${postalSnapshot}`;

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
        shippingFee: shippingResolution.shippingFee,
        destination: payload.destination,
        paymentMethod: effectivePaymentMethod,
        paymentStatus: initialPaymentStatus,
        idempotencyKey,
        postalCode: payload.postalCode?.trim() || null,
        customerName: payload.customerName,
        customerPhone: cleanPhone,
        customerAddress: storedOrderAddress,
        status: 'unreviewed',
      })
      .returning();

    const lineBases = resolvedCart.lines.map((line) => line.lineBasePrice);
    const allocatedLineTotals = allocateFinalPriceAcrossLines(
      lineBases,
      pricingBreakdown.finalPrice,
    );

    const itemValues = resolvedCart.lines.map((line, idx) => {
      const lineTotal = allocatedLineTotals[idx] ?? 0;
      const unitPrice = Math.max(0, Math.round(lineTotal / line.quantity));

      if (line.itemType === 'standard_sku') {
        return {
          id: generateId('item'),
          orderId: secureOrderId,
          itemType: 'standard_sku' as const,
          sectionId: line.sectionId,
          productId: null,
          catalogItemId: line.catalogItemId,
          itemTitle: line.itemTitle,
          unitLabel: line.unitLabel,
          weightGrams: null,
          quantity: line.quantity,
          blend: null,
          grind: null,
          arabicaPctSnapshot: null,
          robustaPctSnapshot: null,
          unitPrice,
          lineTotal,
        };
      }

      return {
        id: generateId('item'),
        orderId: secureOrderId,
        itemType: 'custom_blend' as const,
        sectionId: line.sectionId,
        productId: line.productId,
        catalogItemId: null,
        itemTitle: line.itemTitle,
        unitLabel: line.unitLabel,
        weightGrams: line.weightGrams,
        quantity: line.quantity,
        blend: line.blend,
        grind: line.grind,
        arabicaPctSnapshot: line.arabicaPct,
        robustaPctSnapshot: line.robustaPct,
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
