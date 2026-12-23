export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const input = await readValidatedBody(
    event,
    ShippingConfigSchema,
    'مقادیر هزینه ارسال نامعتبر است.',
  );

  await db.transaction(async (tx) => {
    await setOption('free_shipping_enabled', input.freeShippingEnabled, tx);
    await setOption(
      'free_shipping_min_amount',
      input.freeShippingMinAmount,
      tx,
    );
  });

  return {
    success: true,
    message: 'تنظیمات ارسال (تیپاکس پس‌کرایه و سقف ارسال رایگان) با موفقیت ذخیره شد.',
    shipping: input,
  };
});
