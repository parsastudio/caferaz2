import { and, eq, inArray, isNull, lte, ne, sql } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);
  setHeader(event, 'Cache-Control', 'no-store');

  const [
    totalOrdersRow,
    pendingOrdersRow,
    totalCommentsRow,
    totalRevenueRow,
    activeSectionsRow,
    catalogCountRow,
    lowStockCatalogRow,
    productDto,
  ] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(orders)
      .where(ne(orders.status, 'cancelled')),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(orders)
      .where(inArray(orders.status, ['unreviewed', 'pending'])),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(comments)
      .where(
        and(
          isNull(comments.parentCommentId),
          inArray(comments.status, ['pending', 'approved']),
        ),
      ),
    db
      .select({
        total: sql<string>`coalesce(sum(greatest(${orders.finalPrice} - ${orders.shippingFee}, 0)), 0)::bigint`,
      })
      .from(orders)
      .where(ne(orders.status, 'cancelled')),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(storeSections)
      .where(eq(storeSections.isActive, true)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(catalogItems)
      .where(and(isNull(catalogItems.deletedAt), eq(catalogItems.isActive, true))),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(catalogItems)
      .where(
        and(
          isNull(catalogItems.deletedAt),
          eq(catalogItems.isActive, true),
          eq(catalogItems.trackStock, true),
          lte(catalogItems.stockCount, 5),
        ),
      ),
    getFullProductDto(),
  ]);

  return {
    totalRevenue: Number(totalRevenueRow[0]?.total ?? 0),
    totalOrders: totalOrdersRow[0]?.count ?? 0,
    pendingOrders: pendingOrdersRow[0]?.count ?? 0,
    totalComments: totalCommentsRow[0]?.count ?? 0,
    activeSectionsCount: activeSectionsRow[0]?.count ?? 0,
    catalogItemCount: catalogCountRow[0]?.count ?? 0,
    lowStockCatalogCount: lowStockCatalogRow[0]?.count ?? 0,
    product: productDto,
  };
});
