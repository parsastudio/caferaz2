import { eq } from 'drizzle-orm';
import { createError, readBody } from 'h3';
import { db } from '../../db';
import { options, pricing, products } from '../../db/schema';
import { generateId } from '../../utils/crypto';
import { requireAdminAuth } from '../../utils/session';
import { UpdateProductDetailsInputSchema } from '~/domain/product.schema';

export default defineEventHandler(async (event) => {
  requireAdminAuth(event);

  const body = await readBody(event);
  const parsed = UpdateProductDetailsInputSchema.safeParse(body);

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage:
        parsed.error.issues[0]?.message || 'اطلاعات ارسالی نامعتبر است.',
    });
  }

  const input = parsed.data;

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
      await tx
        .insert(options)
        .values({
          key: 'tehran_delivery_fee',
          value: input.tehranDeliveryFee,
        })
        .onConflictDoUpdate({
          target: options.key,
          set: { value: input.tehranDeliveryFee },
        });
    }

    if (input.lastRoastDate !== undefined) {
      const cleanRoastDate = input.lastRoastDate?.trim() || null;
      await tx
        .insert(options)
        .values({
          key: 'last_roast_date',
          value: cleanRoastDate,
        })
        .onConflictDoUpdate({
          target: options.key,
          set: { value: cleanRoastDate },
        });
    }
  });

  return {
    success: true,
    message:
      'نرخ‌های پایه، موجودی انبار، کرایه پیک و تاریخ رست با موفقیت ذخیره شدند.',
  };
});
