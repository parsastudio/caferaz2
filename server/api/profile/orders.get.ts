import { eq, sql } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'no-store');

  const phone = getAuthenticatedUserPhone(event);
  if (!phone) {
    throw createError({
      statusCode: 401,
      statusMessage: 'لطفاً ابتدا وارد حساب کاربری خود شوید.',
    });
  }

  const query = getQuery(event);
  const limit = Math.min(200, Math.max(1, Number(query.limit) || 50));
  const offset = Math.max(0, Number(query.offset) || 0);
  const cleanPhone = normalizePhone(phone);

  const [userRows, mappedOrders, totalRow, isAdmin] = await Promise.all([
    db.select().from(users).where(eq(users.phone, cleanPhone)).limit(1),
    getOrdersWithItems(eq(orders.customerPhone, cleanPhone), { limit, offset }),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(orders)
      .where(eq(orders.customerPhone, cleanPhone)),
    isAdminAuthenticated(event),
  ]);

  const userRow = userRows[0];
  if (!userRow) {
    clearUserSessionCookie(event);
    throw createError({
      statusCode: 401,
      statusMessage: 'حساب کاربری یافت نشد. لطفاً مجدداً وارد شوید.',
    });
  }

  const userDto = toUserDto(userRow);
  const pendingUserOrdersCount = mappedOrders.filter(
    (o) => o.status === 'unreviewed' || o.status === 'pending',
  ).length;
  const authStatus: GlobalStatusBarData = isAdmin
    ? await resolveGlobalStatusBarData(event, {
        forceAdmin: true,
        forceUserPhone: cleanPhone,
      })
    : {
        type: 'user',
        data: {
          user: userDto,
          pendingUserOrdersCount,
        },
      };

  return {
    user: userDto,
    orders: mappedOrders,
    total: totalRow[0]?.count ?? mappedOrders.length,
    authStatus,
  };
});
