import { and, asc, eq, isNull, ne, sql } from 'drizzle-orm';
import { setHeader } from 'h3';
import { db } from '../../db';
import { comments, orders, pricing, products } from '../../db/schema';
import { requireAdminAuth } from '../../utils/session';
import {
  getLastRoastDateFromDb,
  getTehranDeliveryFeeFromDb,
} from '../../utils/options-repository';
import { toProductDto } from '../../utils/dto-mappers';
import { resolveGlobalStatusBarData } from '../../utils/auth-status';

export default defineEventHandler(async (event) => {
  requireAdminAuth(event);
  setHeader(event, 'Cache-Control', 'no-store');

  const [
    totalOrdersRow,
    pendingOrdersRow,
    totalCommentsRow,
    totalRevenueRow,
    productRow,
    tehranDeliveryFee,
    lastRoastDate,
    authStatus,
  ] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(orders),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(orders)
      .where(ne(orders.status, 'completed')),
    db.select({ count: sql<number>`count(*)::int` }).from(comments),
    db
      .select({
        total: sql<number>`coalesce(sum(${orders.finalPrice}), 0)::int`,
      })
      .from(orders)
      .where(ne(orders.status, 'cancelled')),
    db
      .select()
      .from(products)
      .where(and(isNull(products.deletedAt), eq(products.isActive, true)))
      .orderBy(asc(products.createdAt))
      .limit(1),
    getTehranDeliveryFeeFromDb(),
    getLastRoastDateFromDb(),
    resolveGlobalStatusBarData(event),
  ]);

  const activeOrdersCountRow = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(orders)
    .where(
      sql`${orders.status} IN ('unreviewed', 'pending')`,
    );

  let productDto = null;
  if (productRow[0]) {
    const [pricingRow] = await db
      .select()
      .from(pricing)
      .where(eq(pricing.productId, productRow[0].id))
      .limit(1);

    productDto = toProductDto(
      productRow[0],
      pricingRow ?? null,
      tehranDeliveryFee,
      lastRoastDate,
    );
  }

  return {
    totalRevenue: totalRevenueRow[0]?.total ?? 0,
    totalOrders: totalOrdersRow[0]?.count ?? 0,
    pendingOrders:
      activeOrdersCountRow[0]?.count ?? pendingOrdersRow[0]?.count ?? 0,
    totalComments: totalCommentsRow[0]?.count ?? 0,
    product: productDto,
    authStatus,
  };
});
