import { eq, sql } from 'drizzle-orm';
import { createError, getRouterParam } from 'h3';
import { db } from '../../../db';
import { orderItems, orders, products } from '../../../db/schema';
import { requireAdminAuth } from '../../../utils/session';
import { resolveGlobalStatusBarData } from '../../../utils/auth-status';

export default defineEventHandler(async (event) => {
  requireAdminAuth(event);

  const orderId = getRouterParam(event, 'id');
  if (!orderId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'شناسه سفارش نامعتبر است.',
    });
  }

  await db.transaction(async (tx) => {
    const [existingOrder] = await tx
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    if (!existingOrder) {
      throw createError({
        statusCode: 404,
        statusMessage: 'سفارش مورد نظر یافت نشد.',
      });
    }

    if (
      existingOrder.status === 'unreviewed' ||
      existingOrder.status === 'pending'
    ) {
      const items = await tx
        .select()
        .from(orderItems)
        .where(eq(orderItems.orderId, orderId));

      for (const item of items) {
        const returnGrams = item.weightGrams * item.quantity;
        await tx
          .update(products)
          .set({
            stockGrams: sql`${products.stockGrams} + ${returnGrams}`,
          })
          .where(eq(products.id, item.productId));
      }
    }

    await tx.delete(orders).where(eq(orders.id, orderId));
  });

  const authStatus = await resolveGlobalStatusBarData(event);

  return {
    success: true,
    message: 'سفارش با موفقیت از سیستم حذف گردید.',
    authStatus,
  };
});
