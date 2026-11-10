import { and, asc, desc, eq, isNull } from 'drizzle-orm';
import { setHeader } from 'h3';
import { db } from '../../../db';
import { coupons, products } from '../../../db/schema';
import { requireAdminAuth } from '../../../utils/session';
import { toAdminCouponDto } from '../../../utils/dto-mappers';

export default defineEventHandler(async (event) => {
  requireAdminAuth(event);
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
