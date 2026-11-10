import { eq } from 'drizzle-orm';
import { createError, getRouterParam } from 'h3';
import { db } from '../../../db';
import { coupons } from '../../../db/schema';
import { requireAdminAuth } from '../../../utils/session';

export default defineEventHandler(async (event) => {
  requireAdminAuth(event);

  const id = getRouterParam(event, 'id');
  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: 'شناسه کوپن نامعتبر است.',
    });
  }

  await db
    .update(coupons)
    .set({ deletedAt: new Date(), isActive: false })
    .where(eq(coupons.id, id));

  return {
    success: true,
    message: 'کد تخفیف با موفقیت حذف گردید.',
  };
});
