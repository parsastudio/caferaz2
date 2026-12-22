import { and, eq, isNull } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const id = getRouterParam(event, 'id');
  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: 'شناسه کوپن نامعتبر است.',
    });
  }

  const [deleted] = await db
    .update(coupons)
    .set({ deletedAt: new Date(), isActive: false })
    .where(and(eq(coupons.id, id), isNull(coupons.deletedAt)))
    .returning({ id: coupons.id });

  if (!deleted) {
    throw createError({
      statusCode: 404,
      statusMessage: 'کد تخفیف مورد نظر یافت نشد.',
    });
  }

  return {
    success: true,
    message: 'کد تخفیف با موفقیت حذف گردید.',
  };
});
