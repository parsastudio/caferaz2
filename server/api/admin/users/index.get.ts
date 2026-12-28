import { desc, eq, sql } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);
  setHeader(event, 'Cache-Control', 'no-store');

  const query = getQuery(event);
  const limit = Math.min(1000, Math.max(1, Number(query.limit) || 500));
  const offset = Math.max(0, Number(query.offset) || 0);

  const [rows, totalRow] = await Promise.all([
    db
      .select({
        id: users.id,
        name: users.name,
        phone: users.phone,
        birthDate: users.birthDate,
        address: users.address,
        createdAt: users.createdAt,
        ordersCount: sql<number>`count(CASE WHEN ${orders.id} IS NOT NULL AND ${orders.status} <> 'cancelled' THEN 1 END)::int`,
        totalSpent: sql<string>`coalesce(sum(CASE WHEN ${orders.status} <> 'cancelled' THEN greatest(${orders.finalPrice} - ${orders.shippingFee}, 0) ELSE 0 END), 0)::bigint`,
        lastOrderAt: sql<Date | string | null>`max(${orders.createdAt})`,
      })
      .from(users)
      .leftJoin(orders, eq(orders.customerPhone, users.phone))
      .groupBy(users.id)
      .orderBy(desc(users.createdAt))
      .limit(limit)
      .offset(offset),
    db.select({ count: sql<number>`count(*)::int` }).from(users),
  ]);

  const mapped: AdminUserSummaryDto[] = rows.map((row) => ({
    id: row.id,
    name: row.name,
    phone: row.phone,
    birthDate: row.birthDate ?? null,
    address: row.address ?? null,
    createdAt: row.createdAt.toISOString(),
    ordersCount: row.ordersCount ?? 0,
    totalSpent: Number(row.totalSpent ?? 0),
    lastOrderAt: row.lastOrderAt
      ? new Date(row.lastOrderAt).toISOString()
      : null,
  }));

  return {
    users: mapped,
    total: totalRow[0]?.count ?? mapped.length,
    serverTodayStr: getTehranTodayString(),
  };
});
