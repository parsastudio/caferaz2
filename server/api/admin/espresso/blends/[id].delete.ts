import { and, eq, isNull } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const id = getRouterParam(event, 'id');
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'شناسه نامعتبر است.' });
  }

  const [deleted] = await db
    .update(espressoBlendOptions)
    .set({ deletedAt: new Date(), isActive: false, updatedAt: new Date() })
    .where(
      and(
        eq(espressoBlendOptions.id, id),
        isNull(espressoBlendOptions.deletedAt),
      ),
    )
    .returning({ id: espressoBlendOptions.id, productId: espressoBlendOptions.productId });

  if (!deleted) {
    throw createError({
      statusCode: 404,
      statusMessage: 'ترکیب مورد نظر یافت نشد.',
    });
  }

  invalidateEspressoCache(deleted.productId);

  return {
    success: true,
    message: 'ترکیب حذف شد.',
  };
});
