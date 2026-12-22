import { and, eq, isNull } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const id = getRouterParam(event, 'id');
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'شناسه محصول نامعتبر است.' });
  }

  const input = await readValidatedBody(
    event,
    PatchCatalogItemFlagsSchema,
    'اطلاعات وضعیت محصول نامعتبر است.',
  );

  const [updated] = await db
    .update(catalogItems)
    .set({
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.isFeatured !== undefined
        ? { isFeatured: input.isFeatured }
        : {}),
      updatedAt: new Date(),
    })
    .where(and(eq(catalogItems.id, id), isNull(catalogItems.deletedAt)))
    .returning();

  if (!updated) {
    throw createError({
      statusCode: 404,
      statusMessage: 'محصول مورد نظر یافت نشد.',
    });
  }

  invalidateCatalogItemsCache(updated.sectionId);

  return {
    success: true,
    message: 'وضعیت محصول به‌روزرسانی شد.',
    item: toCatalogItemDto(updated),
  };
});
