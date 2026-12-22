import { and, eq, isNull } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const input = await readValidatedBody(
    event,
    UpdateProductDetailsInputSchema,
    'اطلاعات ارسالی نامعتبر است.',
  );

  await db.transaction(async (tx) => {
    const [existingProduct] = await tx
      .select({ id: products.id, stockGrams: products.stockGrams })
      .from(products)
      .where(and(eq(products.id, input.productId), isNull(products.deletedAt)))
      .limit(1)
      .for('update');

    if (!existingProduct) {
      throw createError({
        statusCode: 404,
        statusMessage: 'محصول مورد نظر در سیستم یافت نشد.',
      });
    }

    if (
      input.expectedStockGrams !== undefined &&
      existingProduct.stockGrams !== input.expectedStockGrams
    ) {
      throw createError({
        statusCode: 409,
        statusMessage:
          'موجودی انبار هم‌زمان توسط سفارش جدیدی تغییر کرده است. لطفاً صفحه را تازه‌سازی کنید و مجدداً ذخیره نمایید.',
      });
    }

    await tx
      .update(products)
      .set({ stockGrams: input.stockGrams })
      .where(eq(products.id, input.productId));

    await tx
      .insert(pricing)
      .values({
        id: generateId('prc'),
        productId: input.productId,
        pricePerKgArabica: input.pricePerKgArabica,
        pricePerKgRobusta: input.pricePerKgRobusta,
      })
      .onConflictDoUpdate({
        target: pricing.productId,
        set: {
          pricePerKgArabica: input.pricePerKgArabica,
          pricePerKgRobusta: input.pricePerKgRobusta,
        },
      });

    if (input.tehranDeliveryFee !== undefined) {
      await setOption('tehran_delivery_fee', input.tehranDeliveryFee, tx);
    }

    if (input.otherCitiesDeliveryFee !== undefined) {
      await setOption(
        'other_cities_delivery_fee',
        input.otherCitiesDeliveryFee,
        tx,
      );
    }

    if (input.freeShippingMinWeightGrams !== undefined) {
      await setOption(
        'free_shipping_min_weight_grams',
        input.freeShippingMinWeightGrams,
        tx,
      );
    }

    if (input.lastRoastDate !== undefined) {
      await setOption('last_roast_date', input.lastRoastDate?.trim() || null, tx);
    }
  });

  return {
    success: true,
    message:
      'نرخ‌های پایه، موجودی انبار، کرایه پیک و تاریخ رست با موفقیت ذخیره شدند.',
  };
});
