import { desc, inArray } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  requireAdminAuth(event);
  setHeader(event, 'Cache-Control', 'no-store');

  const orderRows = await db
    .select()
    .from(orders)
    .orderBy(desc(orders.createdAt));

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

  return {
    orders: orderRows.map((o) =>
      toOrderDto(o, itemsByOrderId.get(o.id) ?? []),
    ),
  };
});
