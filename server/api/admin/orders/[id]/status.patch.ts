import { and, eq, gte, isNull, sql } from 'drizzle-orm';

const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  unreviewed: ['pending', 'completed', 'cancelled'],
  pending: ['unreviewed', 'completed', 'cancelled'],
  cancelled: ['unreviewed', 'pending'],
  completed: [],
};

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const orderId = getRouterParam(event, 'id');
  if (!orderId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'شناسه سفارش نامعتبر است.',
    });
  }

  const body = await readBody(event);
  const parsedStatus = OrderStatusSchema.safeParse(body?.status);

  if (!parsedStatus.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'وضعیت انتخاب‌شده برای سفارش نامعتبر است.',
    });
  }

  const nextStatus = parsedStatus.data;

  // تراکنش اتمیک تغییر وضعیت سفارش با قفل ردیف و ماشین وضعیت (اصل قرمز ۴)
  await db.transaction(async (tx) => {
    const [existingOrder] = await tx
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1)
      .for('update');

    if (!existingOrder) {
      throw createError({
        statusCode: 404,
        statusMessage: 'سفارش مورد نظر یافت نشد.',
      });
    }

    if (existingOrder.status === nextStatus) {
      return;
    }

    const allowedNext = ALLOWED_ORDER_TRANSITIONS[existingOrder.status];
    if (!allowedNext.includes(nextStatus)) {
      throw createError({
        statusCode: 400,
        statusMessage:
          existingOrder.status === 'completed'
            ? 'سفارش تکمیل‌شده قابل تغییر وضعیت نیست.'
            : 'انتقال به وضعیت انتخاب‌شده مجاز نیست.',
      });
    }

    // اگر سفارش لغو شد، موجودی را به صورت اتمیک به انبار برگردان
    if (existingOrder.status !== 'cancelled' && nextStatus === 'cancelled') {
      await restockOrderItems(tx, orderId);
    } else if (
      existingOrder.status === 'cancelled' &&
      nextStatus !== 'cancelled'
    ) {
      const items = await tx
        .select()
        .from(orderItems)
        .where(eq(orderItems.orderId, orderId));

      const requiredByProduct = new Map<string, number>();
      for (const item of items) {
        const current = requiredByProduct.get(item.productId) ?? 0;
        requiredByProduct.set(
          item.productId,
          current + item.weightGrams * item.quantity,
        );
      }

      for (const [productId, requiredGrams] of requiredByProduct.entries()) {
        const updated = await tx
          .update(products)
          .set({
            stockGrams: sql`${products.stockGrams} - ${requiredGrams}`,
          })
          .where(
            and(
              eq(products.id, productId),
              isNull(products.deletedAt),
              eq(products.isActive, true),
              gte(products.stockGrams, requiredGrams),
            ),
          )
          .returning();

        if (updated.length === 0) {
          throw createError({
            statusCode: 400,
            statusMessage:
              'موجودی فیزیکی انبار برای فعال‌سازی مجدد این سفارش کافی نیست یا محصول غیرفعال است.',
          });
        }
      }
    }

    await tx
      .update(orders)
      .set({ status: nextStatus })
      .where(eq(orders.id, orderId));
  });

  const authStatus = await resolveGlobalStatusBarData(event);

  return {
    success: true,
    message: 'وضعیت سفارش با موفقیت به‌روزرسانی شد.',
    authStatus,
  };
});
