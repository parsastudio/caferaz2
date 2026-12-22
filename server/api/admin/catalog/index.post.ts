import { eq } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const input = await readValidatedBody(
    event,
    CreateCatalogItemInputSchema,
    'اطلاعات محصول جدید نامعتبر است.',
  );

  const [section] = await db
    .select({ id: storeSections.id, archetype: storeSections.archetype })
    .from(storeSections)
    .where(eq(storeSections.id, input.sectionId))
    .limit(1);

  if (!section || section.archetype !== 'standard_sku') {
    throw createError({
      statusCode: 400,
      statusMessage: 'بخش انتخاب‌شده معتبر نیست یا از نوع کاتالوگ بسته‌ای نیست.',
    });
  }

  const [created] = await db
    .insert(catalogItems)
    .values({
      id: generateId('cat'),
      sectionId: input.sectionId,
      title: input.title,
      subtitle: input.subtitle,
      description: input.description,
      unitLabel: input.unitLabel,
      price: input.price,
      stockCount: input.stockCount,
      trackStock: input.trackStock,
      imageUrl: input.imageUrl || null,
      badgeText: input.badgeText?.trim() || null,
      isFeatured: input.isFeatured,
      isActive: input.isActive,
      sortOrder: input.sortOrder,
    })
    .returning();

  invalidateCatalogItemsCache(input.sectionId);

  return {
    success: true,
    message: 'محصول جدید با موفقیت اضافه شد.',
    item: toCatalogItemDto(created!),
  };
});
