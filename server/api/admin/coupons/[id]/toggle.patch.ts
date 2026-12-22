import { and, eq, isNull, sql } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const id = getRouterParam(event, 'id');
  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: 'شناسه کوپن نامعتبر است.',
    });
  }

  const [updated] = await db
    .update(coupons)
    .set({ isActive: sql`NOT ${coupons.isActive}` })
    .where(and(eq(coupons.id, id), isNull(coupons.deletedAt)))
    .returning({ isActive: coupons.isActive });

  if (!updated) {
    throw createError({
      statusCode: 404,
      statusMessage: 'کد تخفیف یافت نشد یا حذف شده است.',
    });
  }

  return {
    success: true,
    isActive: updated.isActive,
    message: 'وضعیت فعال‌بودن کد تخفیف تغییر یافت.',
  };
});
