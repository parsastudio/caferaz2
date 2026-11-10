import { eq } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  requireAdminAuth(event);

  const id = getRouterParam(event, 'id');
  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: 'شناسه کوپن نامعتبر است.',
    });
  }

  const [existing] = await db
    .select()
    .from(coupons)
    .where(eq(coupons.id, id))
    .limit(1);

  if (!existing) {
    throw createError({
      statusCode: 404,
      statusMessage: 'کد تخفیف یافت نشد.',
    });
  }

  await db
    .update(coupons)
    .set({ isActive: !existing.isActive })
    .where(eq(coupons.id, id));

  return {
    success: true,
    isActive: !existing.isActive,
    message: 'وضعیت فعال‌بودن کد تخفیف تغییر یافت.',
  };
});
