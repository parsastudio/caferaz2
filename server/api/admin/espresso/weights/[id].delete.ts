import { and, eq, isNull } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const id = getRouterParam(event, 'id');
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'شناسه نامعتبر است.' });
  }

  const [deleted] = await db
    .update(espressoWeightOptions)
    .set({ deletedAt: new Date(), isActive: false, updatedAt: new Date() })
    .where(
      and(
        eq(espressoWeightOptions.id, id),
        isNull(espressoWeightOptions.deletedAt),
      ),
    )
    .returning({ id: espressoWeightOptions.id, productId: espressoWeightOptions.productId });

  if (!deleted) {
    throw createError({
      statusCode: 404,
      statusMessage: 'گزینه وزن مورد نظر یافت نشد.',
    });
  }

  invalidateEspressoCache(deleted.productId);

  return {
    success: true,
    message: 'گزینه وزن حذف شد.',
  };
});
