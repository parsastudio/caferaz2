import { desc, eq, inArray } from 'drizzle-orm';
import { createError, setHeader } from 'h3';
import { db } from '../../db';
import { orderItems, orders, users } from '../../db/schema';
import { getAuthenticatedUserPhone } from '../../utils/session';
import { toOrderDto, toUserDto } from '../../utils/dto-mappers';
import { resolveGlobalStatusBarData } from '../../utils/auth-status';
import { normalizePhone } from '~/core/normalizers';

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

  const [userRows, orderRows, authStatus] = await Promise.all([
    db.select().from(users).where(eq(users.phone, cleanPhone)).limit(1),
    db
      .select()
      .from(orders)
      .where(eq(orders.customerPhone, cleanPhone))
      .orderBy(desc(orders.createdAt)),
    resolveGlobalStatusBarData(event),
  ]);

  const orderIds = orderRows.map((o) => o.id);
  const itemsRows =
    orderIds.length > 0
      ? await db
          .select()
          .from(orderItems)
          .where(inArray(orderItems.orderId, orderIds))
      : [];

  const itemsByOrderId = new Map<string, (typeof orderItems.$inferSelect)[]>();
  itemsRows.forEach((item) => {
    const list = itemsByOrderId.get(item.orderId) ?? [];
    list.push(item);
    itemsByOrderId.set(item.orderId, list);
  });

  const mappedOrders = orderRows.map((o) =>
    toOrderDto(o, itemsByOrderId.get(o.id) ?? []),
  );

  return {
    user: userRows[0] ? toUserDto(userRows[0]) : null,
    orders: mappedOrders,
    authStatus,
  };
});
