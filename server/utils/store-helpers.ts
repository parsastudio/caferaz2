import { and, asc, eq, isNull } from 'drizzle-orm';
import type { DbClient, DbTransaction } from '../db';

export async function getStoreSectionsFromDb(
  onlyActive = false,
  executor: DbClient | DbTransaction = db,
): Promise<StoreSectionDto[]> {
  const load = async () => {
    const rows = await executor
      .select()
      .from(storeSections)
      .where(onlyActive ? eq(storeSections.isActive, true) : undefined)
      .orderBy(asc(storeSections.sortOrder), asc(storeSections.id));
    return rows.map(toStoreSectionDto);
  };

  if (executor !== db) return load();
  return getCachedCatalogValue(
    onlyActive ? 'store_sections:active' : 'store_sections:all',
    load,
  );
}

export async function getStoreSectionBySlugFromDb(
  slug: string,
  options: { requireActive?: boolean } = {},
  executor: DbClient | DbTransaction = db,
): Promise<StoreSectionDto | null> {
  const [row] = await executor
    .select()
    .from(storeSections)
    .where(
      options.requireActive
        ? and(eq(storeSections.slug, slug), eq(storeSections.isActive, true))
        : eq(storeSections.slug, slug),
    )
    .limit(1);

  return row ? toStoreSectionDto(row) : null;
}

export async function getEspressoConfigFromDb(
  productId: string,
  options: { onlyActive?: boolean } = {},
  executor: DbClient | DbTransaction = db,
): Promise<EspressoConfigDto> {
  const onlyActive = options.onlyActive ?? true;
  const load = async () => {
    const [prodRow, weightRows, blendRows, grindRows] = await Promise.all([
      executor
        .select({
          allowCustomWeight: products.allowCustomWeight,
          minCustomWeightGrams: products.minCustomWeightGrams,
          maxCustomWeightGrams: products.maxCustomWeightGrams,
        })
        .from(products)
        .where(eq(products.id, productId))
        .limit(1),
      executor
        .select()
        .from(espressoWeightOptions)
        .where(
          onlyActive
            ? and(
                eq(espressoWeightOptions.productId, productId),
                isNull(espressoWeightOptions.deletedAt),
                eq(espressoWeightOptions.isActive, true),
              )
            : and(
                eq(espressoWeightOptions.productId, productId),
                isNull(espressoWeightOptions.deletedAt),
              ),
        )
        .orderBy(
          asc(espressoWeightOptions.sortOrder),
          asc(espressoWeightOptions.weightGrams),
        ),
      executor
        .select()
        .from(espressoBlendOptions)
        .where(
          onlyActive
            ? and(
                eq(espressoBlendOptions.productId, productId),
                isNull(espressoBlendOptions.deletedAt),
                eq(espressoBlendOptions.isActive, true),
              )
            : and(
                eq(espressoBlendOptions.productId, productId),
                isNull(espressoBlendOptions.deletedAt),
              ),
        )
        .orderBy(
          asc(espressoBlendOptions.sortOrder),
          asc(espressoBlendOptions.createdAt),
        ),
      executor
        .select()
        .from(espressoGrindOptions)
        .where(
          onlyActive
            ? and(
                eq(espressoGrindOptions.productId, productId),
                isNull(espressoGrindOptions.deletedAt),
                eq(espressoGrindOptions.isActive, true),
              )
            : and(
                eq(espressoGrindOptions.productId, productId),
                isNull(espressoGrindOptions.deletedAt),
              ),
        )
        .orderBy(
          asc(espressoGrindOptions.sortOrder),
          asc(espressoGrindOptions.createdAt),
        ),
    ]);

    return {
      weights: weightRows.map(toEspressoWeightOptionDto),
      blends: blendRows.map(toEspressoBlendOptionDto),
      grinds: grindRows.map(toEspressoGrindOptionDto),
      allowCustomWeight: prodRow[0]?.allowCustomWeight ?? true,
      minCustomWeightGrams:
        prodRow[0]?.minCustomWeightGrams ?? DEFAULT_MIN_CUSTOM_WEIGHT_GRAMS,
      maxCustomWeightGrams:
        prodRow[0]?.maxCustomWeightGrams ?? DEFAULT_MAX_CUSTOM_WEIGHT_GRAMS,
    };
  };

  if (executor !== db || !onlyActive) return load();
  return getCachedCatalogValue(`espresso_config:${productId}`, load);
}

export async function getCatalogItemsBySectionFromDb(
  sectionId: string,
  options: { onlyActive?: boolean } = {},
  executor: DbClient | DbTransaction = db,
): Promise<CatalogItemDto[]> {
  const onlyActive = options.onlyActive ?? true;
  const load = async () => {
    const rows = await executor
      .select()
      .from(catalogItems)
      .where(
        onlyActive
          ? and(
              eq(catalogItems.sectionId, sectionId),
              isNull(catalogItems.deletedAt),
              eq(catalogItems.isActive, true),
            )
          : and(
              eq(catalogItems.sectionId, sectionId),
              isNull(catalogItems.deletedAt),
            ),
      )
      .orderBy(asc(catalogItems.sortOrder), asc(catalogItems.createdAt));

    return rows.map(toCatalogItemDto);
  };

  if (executor !== db || !onlyActive) return load();
  return getCachedCatalogValue(`catalog:${sectionId}`, load);
}

export async function getFeaturedCatalogItemsFromDb(
  executor: DbClient | DbTransaction = db,
): Promise<CatalogItemDto[]> {
  const load = async () => {
    const rows = await executor
      .select({ item: catalogItems })
      .from(catalogItems)
      .innerJoin(storeSections, eq(catalogItems.sectionId, storeSections.id))
      .where(
        and(
          eq(storeSections.isActive, true),
          eq(storeSections.archetype, 'standard_sku'),
          isNull(catalogItems.deletedAt),
          eq(catalogItems.isActive, true),
          eq(catalogItems.isFeatured, true),
        ),
      )
      .orderBy(
        asc(storeSections.sortOrder),
        asc(catalogItems.sortOrder),
        asc(catalogItems.createdAt),
      )
      .limit(8);

    return rows.map((r) => toCatalogItemDto(r.item));
  };

  if (executor !== db) return load();
  return getCachedCatalogValue('catalog:featured', load);
}

export function invalidateStoreSectionsCache(): void {
  invalidateCatalogCachePrefix('store_sections:');
  invalidateCatalogCache('catalog:featured');
}

export function invalidateEspressoCache(productId?: string): void {
  if (productId) {
    invalidateCatalogCache(`espresso_config:${productId}`);
    return;
  }
  invalidateCatalogCachePrefix('espresso_config:');
}

export function invalidateCatalogItemsCache(sectionId?: string): void {
  if (sectionId) {
    invalidateCatalogCache(`catalog:${sectionId}`);
  } else {
    invalidateCatalogCachePrefix('catalog:');
  }
  invalidateCatalogCache('catalog:featured');
}
