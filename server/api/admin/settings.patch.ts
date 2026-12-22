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

    if (targetProduct.deletedAt) {
      throw createError({
        statusCode: 404,
        statusMessage: 'کالای هدف حذف شده است.',
      });
    }

    const cleanVal = newValue.trim();
    if (!cleanVal) {
      throw createError({
        statusCode: 400,
        statusMessage: 'نام و توضیحات محصول نمی‌تواند خالی باشد.',
      });
    }

    await db
      .update(products)
      .set({
        name: trimmedPath === 'product.name' ? cleanVal : targetProduct.name,
        description:
          trimmedPath === 'product.description'
            ? cleanVal
            : targetProduct.description,
      })
      .where(eq(products.id, targetProduct.id));

    return {
      success: true,
      message: 'مشخصات محصول با موفقیت در دیتابیس ذخیره شد.',
    };
  }

  await db.transaction(async (tx) => {
    const lockedRaw = await lockOptionForUpdate<unknown>('site_content', tx);
    const currentContent = lockedRaw
      ? deepMergeSiteContent(DEFAULT_SITE_CONTENT, lockedRaw)
      : DEFAULT_SITE_CONTENT;

    let updatedRaw: Record<string, unknown>;
    try {
      updatedRaw = setNestedValue(currentContent, trimmedPath, newValue);
    } catch (err) {
      throw createError({
        statusCode: 400,
        statusMessage:
          err instanceof Error ? err.message : 'مسیر یا مقدار ارسالی نامعتبر است.',
      });
    }

    const merged = rawDeepMerge(
      currentContent as unknown as Record<string, unknown>,
      updatedRaw,
    );
    const validated = SiteContentSchema.safeParse(merged);

    if (!validated.success) {
      throw createError({
        statusCode: 400,
        statusMessage:
          validated.error.issues[0]?.message ||
          'داده‌های ارسالی با ساختار استاندارد متون سایت مطابقت ندارند.',
      });
    }

    await saveSiteContentToDb(validated.data, tx);
  });

  return {
    success: true,
    message: 'تغییر متن با موفقیت در سیستم اعمال شد.',
  };
});
