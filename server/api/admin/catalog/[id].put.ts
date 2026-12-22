import { and, eq, isNull } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const id = getRouterParam(event, 'id');
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'شناسه محصول نامعتبر است.' });
  }

  const input = await readValidatedBody(
    event,
    UpdateCatalogItemInputSchema,
    'اطلاعات ویرایش محصول نامعتبر است.',
  );

  if (input.sectionId !== undefined) {
    const [section] = await db
      .select({ id: storeSections.id, archetype: storeSections.archetype })
      .from(storeSections)
      .where(eq(storeSections.id, input.sectionId))
      .limit(1);

    if (!section || section.archetype !== 'standard_sku') {
      throw createError({
        statusCode: 400,
        statusMessage: 'بخش انتخاب‌شده نامعتبر است.',
      });
    }
  }

  const [existing] = await db
    .select({ id: catalogItems.id, sectionId: catalogItems.sectionId })
    .from(catalogItems)
    .where(and(eq(catalogItems.id, id), isNull(catalogItems.deletedAt)))
    .limit(1);

  if (!existing) {
    throw createError({
      statusCode: 404,
      statusMessage: 'محصول مورد نظر یافت نشد.',
    });
  }

  const [updated] = await db
    .update(catalogItems)
    .set({
      ...(input.sectionId !== undefined ? { sectionId: input.sectionId } : {}),
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.subtitle !== undefined ? { subtitle: input.subtitle } : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
      ...(input.unitLabel !== undefined ? { unitLabel: input.unitLabel } : {}),
      ...(input.price !== undefined ? { price: input.price } : {}),
      ...(input.stockCount !== undefined
        ? { stockCount: input.stockCount }
        : {}),
      ...(input.trackStock !== undefined
        ? { trackStock: input.trackStock }
        : {}),
      ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
      ...(input.badgeText !== undefined
        ? { badgeText: input.badgeText?.trim() || null }
        : {}),
      ...(input.isFeatured !== undefined
        ? { isFeatured: input.isFeatured }
        : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      updatedAt: new Date(),
    })
    .where(eq(catalogItems.id, id))
    .returning();

  invalidateCatalogItemsCache(existing.sectionId);
  if (input.sectionId && input.sectionId !== existing.sectionId) {
    invalidateCatalogItemsCache(input.sectionId);
  }

  return {
    success: true,
    message: 'محصول با موفقیت ویرایش شد.',
    item: toCatalogItemDto(updated!),
  };
});
