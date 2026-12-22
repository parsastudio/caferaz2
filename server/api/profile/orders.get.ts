import { eq } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'no-store');

  const phone = getAuthenticatedUserPhone(event);
  if (!phone) {
    throw createError({
      statusCode: 401,
      statusMessage: 'لطفاً ابتدا وارد حساب کاربری خود شوید.',
    });
  }

  const cleanPhone = normalizePhone(phone);

  const [userRows, mappedOrders, authStatus] = await Promise.all([
    db.select().from(users).where(eq(users.phone, cleanPhone)).limit(1),
    getOrdersWithItems(eq(orders.customerPhone, cleanPhone)),
    resolveGlobalStatusBarData(event),
  ]);

  if (!userRows[0]) {
    clearUserSessionCookie(event);
    throw createError({
      statusCode: 401,
      statusMessage: 'حساب کاربری یافت نشد. لطفاً مجدداً وارد شوید.',
    });
  }

  return {
    user: toUserDto(userRows[0]),
    orders: mappedOrders,
    authStatus,
  };
});
