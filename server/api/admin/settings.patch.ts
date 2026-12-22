import { and, asc, eq, isNull } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const input = await readValidatedBody(
    event,
    UpdateSingleContentKeySchema,
    'اطلاعات کلید محتوا معتبر نیست.',
  );

  const trimmedPath = input.path.trim();
  const forbiddenSegments = new Set(['__proto__', 'constructor', 'prototype']);
  if (trimmedPath.split('.').some((s) => !s || forbiddenSegments.has(s))) {
    throw createError({
      statusCode: 400,
      statusMessage: 'مسیر کلید محتوا نامعتبر است.',
    });
  }
  const newValue = input.newValue;

  if (
    trimmedPath === 'product.name' ||
    trimmedPath === 'product.description'
  ) {
    const [targetProduct] = await db
      .select()
      .from(products)
      .where(
        input.productId
          ? eq(products.id, input.productId)
          : and(isNull(products.deletedAt), eq(products.isActive, true)),
      )
      .orderBy(asc(products.createdAt))
      .limit(1);

    if (!targetProduct) {
      throw createError({
        statusCode: 404,
        statusMessage: 'کالای هدف در پایگاه داده یافت نشد.',
      });
    }

    await db
      .update(products)
      .set({
        name: trimmedPath === 'product.name' ? newValue : targetProduct.name,
        description:
          trimmedPath === 'product.description'
            ? newValue
            : targetProduct.description,
      })
      .where(eq(products.id, targetProduct.id));

    return {
      success: true,
      message: 'مشخصات محصول با موفقیت در دیتابیس ذخیره شد.',
    };
  }

  const currentContent = await getSiteContentFromDb();
  const updatedRaw = setNestedValue(
    currentContent,
    trimmedPath,
    newValue,
  );
  const merged = deepMergeSiteContent(currentContent, updatedRaw);
  const validated = SiteContentSchema.safeParse(merged);

  if (!validated.success) {
    throw createError({
      statusCode: 400,
      statusMessage:
        'داده‌های ارسالی با ساختار استاندارد متون سایت مطابقت ندارند.',
    });
  }

  await saveSiteContentToDb(validated.data);

  return {
    success: true,
    message: 'تغییر متن با موفقیت در سیستم اعمال شد.',
  };
});
