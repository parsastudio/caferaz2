import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const input = await readValidatedBody(
    event,
    CreateCouponInputSchema,
    'اطلاعات کوپن معتبر نیست.',
  );
  let finalCode = input.code?.trim().toUpperCase();

  if (!finalCode) {
    const randSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();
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
        ).padStart(2, '0')}T00:00:00.000+03:30`,
      );
    }
  }

  if (input.validTo && input.validTo.trim() !== '') {
    const parsedTo = parseJalaliString(input.validTo);
    if (parsedTo) {
      validToDate = new Date(
        `${parsedTo.gy}-${String(parsedTo.gm).padStart(2, '0')}-${String(
          parsedTo.gd,
        ).padStart(2, '0')}T23:59:59.999+03:30`,
      );
    }
  }

  const sanitizedMinWeight =
    (input.type === 'conditional' || input.type === 'user_code') &&
    input.minWeightGrams &&
    input.minWeightGrams > 0
      ? input.minWeightGrams
      : null;
  const sanitizedMaxDiscount =
    input.discountType === 'percentage' &&
    input.maxDiscountAmount &&
    input.maxDiscountAmount > 0
      ? input.maxDiscountAmount
      : null;
  const sanitizedAllowStacking =
    input.type === 'user_code' ? input.allowStacking : false;

  let inserted: typeof coupons.$inferSelect | undefined;
  try {
    inserted = await db.transaction(async (tx) => {
      if (input.productId) {
        const [productExists] = await tx
          .select({ id: products.id })
          .from(products)
          .where(eq(products.id, input.productId))
          .limit(1);
        if (!productExists) {
          throw createError({
            statusCode: 404,
            statusMessage: 'کالای هدف انتخاب‌شده یافت نشد.',
          });
        }
      }

      if (input.scope === 'section' && input.sectionId) {
        const [sectionExists] = await tx
          .select({ id: storeSections.id })
          .from(storeSections)
          .where(eq(storeSections.id, input.sectionId))
          .limit(1);
        if (!sectionExists) {
          throw createError({
            statusCode: 404,
            statusMessage: 'بخش هدف انتخاب‌شده یافت نشد.',
          });
        }
      }

      const [existingCode] = await tx
        .select()
        .from(coupons)
        .where(eq(coupons.code, finalCode))
        .limit(1)
        .for('update');

      if (existingCode && !existingCode.deletedAt) {
        throw createError({
          statusCode: 400,
          statusMessage: 'این کد تخفیف قبلاً در سیستم ثبت شده است.',
        });
      }

      if (existingCode && existingCode.deletedAt) {
        await tx
          .update(coupons)
          .set({ code: `${existingCode.code}__DEL_${Date.now()}` })
          .where(eq(coupons.id, existingCode.id));
      }

      const [created] = await tx
        .insert(coupons)
        .values({
          id: generateId('cp'),
          code: finalCode,
          type: input.type,
          scope: input.scope,
          discountType: input.discountType,
          discountValue: input.discountValue,
          productId: input.productId || null,
          sectionId: input.scope === 'section' ? (input.sectionId || null) : null,
          minWeightGrams: sanitizedMinWeight,
          minOrderAmount:
            input.minOrderAmount && input.minOrderAmount > 0
              ? input.minOrderAmount
              : null,
          validFrom: validFromDate,
          validTo: validToDate,
          maxDiscountAmount: sanitizedMaxDiscount,
          isActive: input.isActive,
          allowStacking: sanitizedAllowStacking,
        })
        .returning();

      return created;
    });
  } catch (err) {
    const pgCode =
      typeof err === 'object' && err !== null && 'code' in err
        ? (err as { code?: string }).code
        : undefined;
    if (pgCode === '23505') {
      throw createError({
        statusCode: 400,
        statusMessage: 'این کد تخفیف قبلاً در سیستم ثبت شده است.',
      });
    }
    throw err;
  }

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
