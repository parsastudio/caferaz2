import { and, eq, isNull } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const id = getRouterParam(event, 'id');
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'شناسه محصول نامعتبر است.' });
  }

  const [deleted] = await db
    .update(catalogItems)
    .set({
      deletedAt: new Date(),
      isActive: false,
      isFeatured: false,
      updatedAt: new Date(),
    })
    .where(and(eq(catalogItems.id, id), isNull(catalogItems.deletedAt)))
    .returning({ id: catalogItems.id, sectionId: catalogItems.sectionId });

  if (!deleted) {
    throw createError({
      statusCode: 404,
      statusMessage: 'محصول مورد نظر یافت نشد.',
    });
  }

  invalidateCatalogItemsCache(deleted.sectionId);

  return {
    success: true,
    message: 'محصول با موفقیت حذف گردید.',
  };
});
