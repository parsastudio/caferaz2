export default defineEventHandler(async (event) => {
  requireAdminAuth(event);
  setHeader(event, 'Cache-Control', 'no-store');

  const product = await getFullProductDto();

  if (!product) {
    throw createError({
      statusCode: 404,
      statusMessage: 'محصول فعالی در سیستم یافت نشد.',
    });
  }

  return { product };
});
