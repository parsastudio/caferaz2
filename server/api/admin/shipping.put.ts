export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const input = await readValidatedBody(
    event,
    ShippingConfigSchema,
    'مقادیر هزینه ارسال نامعتبر است.',
  );

  await db.transaction(async (tx) => {
    await setOption('tehran_delivery_fee', input.tehranDeliveryFee, tx);
    await setOption(
      'other_cities_delivery_fee',
      input.otherCitiesDeliveryFee,
      tx,
    );
  });

  return {
    success: true,
    message: 'هزینه‌های ارسال تهران و سایر شهرها با موفقیت ذخیره شد.',
    shipping: input,
  };
});
