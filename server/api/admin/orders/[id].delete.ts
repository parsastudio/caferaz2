import { eq } from 'drizzle-orm';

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
      await restockOrderItems(tx, orderId);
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
