import { eq } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  requireAdminAuth(event);

  const input = await readValidatedBody(
    event,
    UpdateProductDetailsInputSchema,
    'اطلاعات ارسالی نامعتبر است.',
  );

  await db.transaction(async (tx) => {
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
