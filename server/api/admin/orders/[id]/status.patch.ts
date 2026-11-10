import { and, eq, gte, sql } from 'drizzle-orm';
import { createError, getRouterParam, readBody } from 'h3';
import { db } from '../../../../db';
import { orderItems, orders, products } from '../../../../db/schema';
import { requireAdminAuth } from '../../../../utils/session';
import { resolveGlobalStatusBarData } from '../../../../utils/auth-status';
import { OrderStatusSchema } from '~/domain/order.schema';

export default defineEventHandler(async (event) => {
  requireAdminAuth(event);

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

  // تراکنش اتمیک تغییر وضعیت سفارش و مدیریت بازگشت/کسر موجودی انبار (اصل قرمز ۴)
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

    if (existingOrder.status === nextStatus) {
      return;
    }

    const items = await tx
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, orderId));

    // اگر سفارش لغو شد، موجودی را به صورت اتمیک به انبار برگردان
    if (existingOrder.status !== 'cancelled' && nextStatus === 'cancelled') {
      for (const item of items) {
        const returnGrams = item.weightGrams * item.quantity;
        await tx
          .update(products)
          .set({
            stockGrams: sql`${products.stockGrams} + ${returnGrams}`,
          })
          .where(eq(products.id, item.productId));
      }
    } else if (
      existingOrder.status === 'cancelled' &&
      nextStatus !== 'cancelled'
    ) {
      // اگر سفارش لغوشده دوباره فعال شد، موجودی را به صورت اتمیک با گارد بررسی و کسر کن
      for (const item of items) {
        const requiredGrams = item.weightGrams * item.quantity;
        const updated = await tx
          .update(products)
          .set({
            stockGrams: sql`${products.stockGrams} - ${requiredGrams}`,
          })
          .where(
            and(
              eq(products.id, item.productId),
              gte(products.stockGrams, requiredGrams),
            ),
          )
          .returning();

        if (updated.length === 0) {
          throw createError({
            statusCode: 400,
            statusMessage:
              'موجودی فیزیکی انبار برای فعال‌سازی مجدد این سفارش کافی نیست.',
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
