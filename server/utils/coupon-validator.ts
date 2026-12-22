import { and, eq, isNull } from 'drizzle-orm';
import type { DbClient, DbTransaction } from '../db';

export async function validateUserCouponForOrder(params: {
  executor: DbClient | DbTransaction;
  code: string;
  productId: string;
  totalWeightGrams: number;
  phone?: string | null;
  serverTodayStr: string;
  checkUsage?: boolean;
}) {
  const cleanCode = params.code.trim().toUpperCase();
  const [couponRow] = await params.executor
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

  if (!isCouponDateWithinRange(couponRow, params.serverTodayStr)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'این کد تخفیف منقضی شده یا هنوز فعال نشده است.',
    });
  }

  if (
    couponRow.scope === 'espresso' &&
    couponRow.productId &&
    couponRow.productId !== params.productId
  ) {
    throw createError({
      statusCode: 400,
      statusMessage: 'این کد تخفیف فقط برای قهوه اسپرسو فله معتبر است.',
    });
  }

  if (
    couponRow.minWeightGrams &&
    couponRow.minWeightGrams > 0 &&
    params.totalWeightGrams < couponRow.minWeightGrams
  ) {
    throw createError({
      statusCode: 400,
      statusMessage: `حداقل وزن قهوه فله برای استفاده از این کد تخفیف ${formatPersianNumber(couponRow.minWeightGrams)} گرم است.`,
    });
  }

  if (params.checkUsage && params.phone) {
    const [usageRow] = await params.executor
      .select({ id: couponUsages.id })
      .from(couponUsages)
      .where(
        and(
          eq(couponUsages.couponId, couponRow.id),
          eq(couponUsages.phone, params.phone),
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

  return couponRow;
}
