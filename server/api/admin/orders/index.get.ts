import { sql } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);
  setHeader(event, 'Cache-Control', 'no-store');

  const query = getQuery(event);
  const limit = Math.min(500, Math.max(1, Number(query.limit) || 100));
  const offset = Math.max(0, Number(query.offset) || 0);

  const [ordersList, totalRow] = await Promise.all([
    getOrdersWithItems(undefined, { limit, offset }),
    db.select({ count: sql<number>`count(*)::int` }).from(orders),
  ]);

  return {
    orders: ordersList,
    total: totalRow[0]?.count ?? ordersList.length,
  };
});
