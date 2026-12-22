import { and, asc, desc, eq, isNull } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);
  setHeader(event, 'Cache-Control', 'no-store');

  const [couponRows, productRows] = await Promise.all([
    db
      .select()
      .from(coupons)
      .where(isNull(coupons.deletedAt))
      .orderBy(desc(coupons.createdAt), desc(coupons.id)),
    db
      .select({ id: products.id, name: products.name })
      .from(products)
      .where(and(isNull(products.deletedAt), eq(products.isActive, true)))
      .orderBy(asc(products.createdAt)),
  ]);

  return {
    coupons: couponRows.map(toAdminCouponDto),
    products: productRows,
  };
});
