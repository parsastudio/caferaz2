export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);
  setHeader(event, 'Cache-Control', 'no-store');

  const product = await getFullProductDto();
  if (!product) {
    throw createError({
      statusCode: 404,
      statusMessage: 'محصول اسپرسو فعالی در سیستم یافت نشد.',
    });
  }

  const [config, shipping] = await Promise.all([
    getEspressoConfigFromDb(product.id, { onlyActive: false }),
    getShippingOptionsFromDb(),
  ]);

  return {
    product,
    config,
    shipping,
  };
});
