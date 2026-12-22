import { and, asc, desc, eq, isNull, sql } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);
  setHeader(event, 'Cache-Control', 'no-store');

  const query = getQuery(event);
  const limit = Math.min(500, Math.max(1, Number(query.limit) || 100));
  const offset = Math.max(0, Number(query.offset) || 0);

  const [couponRows, totalRow, productRows, sections] = await Promise.all([
    db
      .select()
      .from(coupons)
      .where(isNull(coupons.deletedAt))
      .orderBy(desc(coupons.createdAt), desc(coupons.id))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(coupons)
      .where(isNull(coupons.deletedAt)),
    db
      .select({ id: products.id, name: products.name })
      .from(products)
      .where(and(isNull(products.deletedAt), eq(products.isActive, true)))
      .orderBy(asc(products.createdAt)),
    getStoreSectionsFromDb(false),
  ]);

  return {
    coupons: couponRows.map(toAdminCouponDto),
    total: totalRow[0]?.count ?? couponRows.length,
    products: productRows,
    sections,
  };
});
