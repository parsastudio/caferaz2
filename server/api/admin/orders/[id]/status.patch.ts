import { and, eq, gte, isNull, sql } from 'drizzle-orm';
import { z } from 'zod';

const UpdateOrderStatusBodySchema = z.object({
  status: OrderStatusSchema,
});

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

  const { status: nextStatus } = await readValidatedBody(
    event,
    UpdateOrderStatusBodySchema,
    'وضعیت انتخاب‌شده برای سفارش نامعتبر است.',
  );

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

      const beansByProduct = new Map<
        string,
        { arabicaGrams: number; robustaGrams: number }
      >();
      const qtyByCatalogItem = new Map<string, number>();

      for (const item of items) {
        if (item.itemType === 'standard_sku') {
          if (item.catalogItemId) {
            qtyByCatalogItem.set(
              item.catalogItemId,
              (qtyByCatalogItem.get(item.catalogItemId) ?? 0) + item.quantity,
            );
          }
          continue;
        }

        if (!item.productId || !item.weightGrams) continue;

        const fallbackPct = parseBlendPercentagesFromLabel(item.blend) ?? {
          arabicaPct: 50,
          robustaPct: 50,
        };
        const req = calculateBlendBeanRequirements(
          item.weightGrams,
          item.quantity,
          item.arabicaPctSnapshot ?? fallbackPct.arabicaPct,
          item.robustaPctSnapshot ?? fallbackPct.robustaPct,
        );
        const current = beansByProduct.get(item.productId) ?? {
          arabicaGrams: 0,
          robustaGrams: 0,
        };
        beansByProduct.set(item.productId, {
          arabicaGrams: current.arabicaGrams + req.arabicaGrams,
          robustaGrams: current.robustaGrams + req.robustaGrams,
        });
      }

      const sortedProductIds = Array.from(beansByProduct.keys()).sort();
      for (const productId of sortedProductIds) {
        const req = beansByProduct.get(productId)!;
        const updated = await tx
          .update(products)
          .set({
            stockArabicaGrams: sql`${products.stockArabicaGrams} - ${req.arabicaGrams}`,
            stockRobustaGrams: sql`${products.stockRobustaGrams} - ${req.robustaGrams}`,
          })
          .where(
            and(
              eq(products.id, productId),
              isNull(products.deletedAt),
              eq(products.isActive, true),
              gte(products.stockArabicaGrams, req.arabicaGrams),
              gte(products.stockRobustaGrams, req.robustaGrams),
            ),
          )
          .returning();

        if (updated.length === 0) {
          throw createError({
            statusCode: 400,
            statusMessage:
              'موجودی فیزیکی دانه عربیکا یا روبوستا برای فعال‌سازی مجدد این سفارش کافی نیست یا محصول غیرفعال است.',
          });
        }
      }

      const sortedCatalogIds = Array.from(qtyByCatalogItem.keys()).sort();
      for (const catalogItemId of sortedCatalogIds) {
        const reqQty = qtyByCatalogItem.get(catalogItemId)!;
        const [catalogRow] = await tx
          .select({
            id: catalogItems.id,
            trackStock: catalogItems.trackStock,
            isActive: catalogItems.isActive,
            deletedAt: catalogItems.deletedAt,
          })
          .from(catalogItems)
          .where(eq(catalogItems.id, catalogItemId))
          .limit(1);

        if (!catalogRow || !catalogRow.isActive || catalogRow.deletedAt) {
          throw createError({
            statusCode: 400,
            statusMessage:
              'یکی از محصولات این سفارش حذف یا غیرفعال شده و امکان فعال‌سازی مجدد آن وجود ندارد.',
          });
        }

        if (!catalogRow.trackStock) continue;

        const updatedItem = await tx
          .update(catalogItems)
          .set({
            stockCount: sql`${catalogItems.stockCount} - ${reqQty}`,
          })
          .where(
            and(
              eq(catalogItems.id, catalogItemId),
              gte(catalogItems.stockCount, reqQty),
            ),
          )
          .returning();

        if (updatedItem.length === 0) {
          throw createError({
            statusCode: 400,
            statusMessage:
              'موجودی عددی یکی از محصولات بسته‌ای برای فعال‌سازی مجدد این سفارش کافی نیست.',
          });
        }
      }
    }

    await tx
      .update(orders)
      .set({ status: nextStatus })
      .where(eq(orders.id, orderId));
  });

  return {
    success: true,
    message: 'وضعیت سفارش با موفقیت به‌روزرسانی شد.',
  };
});
