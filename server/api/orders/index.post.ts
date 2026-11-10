import crypto from 'node:crypto';
import { and, eq, gte, isNull, sql } from 'drizzle-orm';
import { createError, readBody } from 'h3';
import { db } from '../../db';
import {
  coupons,
  couponUsages,
  options,
  orderItems,
  orders,
  pricing,
  products,
  users,
} from '../../db/schema';
import { generateId } from '../../utils/crypto';
import { verifyAndConsumeOtpCode } from '../../utils/otp';
import {
  getAuthenticatedUserPhone,
  setUserSessionCookie,
} from '../../utils/session';
import { resolveGlobalStatusBarData } from '../../utils/auth-status';
import { getSiteContentFromDb } from '../../utils/options-repository';
import { toAdminCouponDto, toOrderDto } from '../../utils/dto-mappers';
import { CreateOrderPayloadSchema } from '~/domain/order.schema';
import { DEFAULT_TEHRAN_DELIVERY_FEE } from '~/domain/product.schema';
import {
  calculateAdvancedPriceMetrics,
  getBlendProfile,
} from '~/core/pricing-engine';
import { normalizePhone } from '~/core/normalizers';

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const parsed = CreateOrderPayloadSchema.safeParse(body);

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage:
        parsed.error.issues[0]?.message || 'اطلاعات سفارش معتبر نیست.',
    });
  }

  const payload = parsed.data;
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
  const totalWeightNeeded = payload.weightGrams * payload.quantity;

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

    const blendProfile = getBlendProfile(
      payload.blend,
      siteContent.product.blends,
    );

    const pricingBreakdown = calculateAdvancedPriceMetrics({
      productId: payload.productId,
      pricing: pricingRow
        ? {
            pricePerKgArabica: pricingRow.pricePerKgArabica,
            pricePerKgRobusta: pricingRow.pricePerKgRobusta,
          }
        : null,
      blendProfile,
      weightGrams: payload.weightGrams,
      quantity: payload.quantity,
      activeCoupons: activeCouponsRows.map(toAdminCouponDto),
      appliedUserCouponCode: payload.appliedCouponCode,
      userPhone: cleanPhone,
      couponUsages: [],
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

    // ۶. محاسبه کرایه ارسال تهران از دیتابیس
    let shippingFee = 0;
    if (
      payload.destination === 'tehran' &&
      payload.tehranZone === 'other_tehran'
    ) {
      const [feeOpt] = await tx
        .select()
        .from(options)
        .where(eq(options.key, 'tehran_delivery_fee'))
        .limit(1);

      shippingFee =
        feeOpt && typeof feeOpt.value === 'number'
          ? feeOpt.value
          : DEFAULT_TEHRAN_DELIVERY_FEE;
    }

    const totalOrderFinalPrice = pricingBreakdown.finalPrice + shippingFee;
    const unitPrice = Math.round(
      pricingBreakdown.finalPrice / Math.max(1, payload.quantity),
    );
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
        tehranZone:
          payload.destination === 'tehran' ? payload.tehranZone : null,
        paymentMethod: effectivePaymentMethod,
        postalCode: payload.postalCode?.trim() || null,
        customerName: payload.customerName,
        customerPhone: cleanPhone,
        customerAddress: rawCleanAddress,
        status: 'unreviewed',
      })
      .returning();

    const [insertedItem] = await tx
      .insert(orderItems)
      .values({
        id: generateId('item'),
        orderId: secureOrderId,
        productId: payload.productId,
        weightGrams: payload.weightGrams,
        quantity: payload.quantity,
        blend: payload.blend,
        grind: payload.grind,
        grindType: `ترکیب: ${payload.blend} | آسیاب: ${payload.grind}`,
        price: unitPrice,
      })
      .returning();

    return toOrderDto(insertedOrder!, insertedItem ? [insertedItem] : []);
  });

  setUserSessionCookie(event, cleanPhone);
  const authStatus = await resolveGlobalStatusBarData(event);

  return {
    success: true,
    order: createdOrderDto,
    authStatus,
  };
});
