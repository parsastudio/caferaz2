import { eq } from 'drizzle-orm';
import { createError, readBody } from 'h3';
import { db } from '../../../db';
import { coupons, couponUsages } from '../../../db/schema';
import { generateId } from '../../../utils/crypto';
import { requireAdminAuth } from '../../../utils/session';
import { toAdminCouponDto } from '../../../utils/dto-mappers';
import { CreateCouponInputSchema } from '~/domain/coupon.schema';
import { parseJalaliString } from '~/core/jalali';

export default defineEventHandler(async (event) => {
  requireAdminAuth(event);

  const body = await readBody(event);
  const parsed = CreateCouponInputSchema.safeParse(body);

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage:
        parsed.error.issues[0]?.message || 'اطلاعات کوپن معتبر نیست.',
    });
  }

  const input = parsed.data;
  let finalCode = input.code?.trim().toUpperCase();

  if (!finalCode) {
    const randSuffix = Math.floor(100 + Math.random() * 900);
    if (input.type === 'product_direct') {
      finalCode = `DIR-${input.discountValue}${
        input.discountType === 'percentage' ? 'PCT' : 'TM'
      }-${randSuffix}`;
    } else if (input.type === 'conditional') {
      finalCode = `COND-${
        input.minWeightGrams ? `${input.minWeightGrams / 1000}KG` : 'VAL'
      }-${randSuffix}`;
    } else {
      throw createError({
        statusCode: 400,
        statusMessage:
          'وارد کردن کد تخفیف برای کوپن‌های دستی کاربر الزامی است.',
      });
    }
  }

  let validFromDate: Date | null = null;
  let validToDate: Date | null = null;

  if (input.validFrom && input.validFrom.trim() !== '') {
    const parsedFrom = parseJalaliString(input.validFrom);
    if (parsedFrom) {
      validFromDate = new Date(
        `${parsedFrom.gy}-${String(parsedFrom.gm).padStart(2, '0')}-${String(
          parsedFrom.gd,
        ).padStart(2, '0')}T00:00:00.000Z`,
      );
    }
  }

  if (input.validTo && input.validTo.trim() !== '') {
    const parsedTo = parseJalaliString(input.validTo);
    if (parsedTo) {
      validToDate = new Date(
        `${parsedTo.gy}-${String(parsedTo.gm).padStart(2, '0')}-${String(
          parsedTo.gd,
        ).padStart(2, '0')}T23:59:59.999Z`,
      );
    }
  }

  const [existingCode] = await db
    .select()
    .from(coupons)
    .where(eq(coupons.code, finalCode))
    .limit(1);

  if (existingCode && !existingCode.deletedAt) {
    throw createError({
      statusCode: 400,
      statusMessage: 'این کد تخفیف قبلاً در سیستم ثبت شده است.',
    });
  }

  const inserted = await db.transaction(async (tx) => {
    if (existingCode && existingCode.deletedAt) {
      await tx
        .delete(couponUsages)
        .where(eq(couponUsages.couponId, existingCode.id));

      const [revived] = await tx
        .update(coupons)
        .set({
          type: input.type,
          discountType: input.discountType,
          discountValue: input.discountValue,
          productId: input.productId || null,
          minWeightGrams: input.minWeightGrams || null,
          validFrom: validFromDate,
          validTo: validToDate,
          maxDiscountAmount: input.maxDiscountAmount || null,
          isActive: input.isActive,
          allowStacking: input.allowStacking,
          createdAt: new Date(),
          deletedAt: null,
        })
        .where(eq(coupons.id, existingCode.id))
        .returning();

      return revived;
    }

    const [created] = await tx
      .insert(coupons)
      .values({
        id: generateId('cp'),
        code: finalCode,
        type: input.type,
        discountType: input.discountType,
        discountValue: input.discountValue,
        productId: input.productId || null,
        minWeightGrams: input.minWeightGrams || null,
        validFrom: validFromDate,
        validTo: validToDate,
        maxDiscountAmount: input.maxDiscountAmount || null,
        isActive: input.isActive,
        allowStacking: input.allowStacking,
      })
      .returning();

    return created;
  });

  if (!inserted) {
    throw createError({
      statusCode: 500,
      statusMessage: 'خطا در ذخیره کوپن در دیتابیس.',
    });
  }

  return {
    success: true,
    message: 'کد تخفیف با موفقیت در سیستم تعریف شد.',
    coupon: toAdminCouponDto(inserted),
  };
});
