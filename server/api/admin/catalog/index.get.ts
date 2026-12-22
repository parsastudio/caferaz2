import { and, asc, eq, isNull } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);
  setHeader(event, 'Cache-Control', 'no-store');

  const query = getQuery(event);
  const sectionId =
    typeof query.sectionId === 'string' && query.sectionId.trim()
      ? query.sectionId.trim()
      : null;

  const [sections, items] = await Promise.all([
    getStoreSectionsFromDb(false),
    db
      .select()
      .from(catalogItems)
      .where(
        sectionId
          ? and(
              isNull(catalogItems.deletedAt),
              eq(catalogItems.sectionId, sectionId),
            )
          : isNull(catalogItems.deletedAt),
      )
      .orderBy(
        asc(catalogItems.sectionId),
        asc(catalogItems.sortOrder),
        asc(catalogItems.createdAt),
      ),
  ]);

  return {
    sections: sections.filter((s) => s.archetype === 'standard_sku'),
    items: items.map(toCatalogItemDto),
  };
});
