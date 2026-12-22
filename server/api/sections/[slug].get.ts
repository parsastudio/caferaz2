export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store');

  const rawSlug = getRouterParam(event, 'slug')?.trim();
  const parsedSlug = StoreSectionSlugSchema.safeParse(rawSlug);
  if (!parsedSlug.success) {
    throw createError({
      statusCode: 404,
      statusMessage: 'بخش مورد نظر یافت نشد.',
    });
  }

  const section = await getStoreSectionBySlugFromDb(parsedSlug.data, {
    requireActive: true,
  });

  if (!section) {
    throw createError({
      statusCode: 404,
      statusMessage: 'این بخش در حال حاضر فعال نیست یا یافت نشد.',
    });
  }

  if (section.archetype !== 'standard_sku') {
    throw createError({
      statusCode: 404,
      statusMessage: 'این بخش دارای صفحه کاتالوگ مستقل نیست.',
    });
  }

  const [items, shipping] = await Promise.all([
    getCatalogItemsBySectionFromDb(section.id, { onlyActive: true }),
    getShippingOptionsFromDb(),
  ]);

  return {
    section,
    items,
    shipping,
  };
});
