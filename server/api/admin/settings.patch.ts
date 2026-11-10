import { and, asc, eq, isNull } from 'drizzle-orm';
import { createError, readBody } from 'h3';
import { db } from '../../db';
import { products } from '../../db/schema';
import { requireAdminAuth } from '../../utils/session';
import {
  getSiteContentFromDb,
  saveSiteContentToDb,
} from '../../utils/options-repository';
import {
  SiteContentSchema,
  UpdateSingleContentKeySchema,
} from '~/domain/content.schema';
import {
  deepMergeSiteContent,
  setNestedValue,
} from '~/core/content-flattener';

export default defineEventHandler(async (event) => {
  requireAdminAuth(event);

  const body = await readBody(event);
  const parsed = UpdateSingleContentKeySchema.safeParse(body);

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage:
        parsed.error.issues[0]?.message || 'اطلاعات کلید محتوا معتبر نیست.',
    });
  }

  const trimmedPath = parsed.data.path.trim();
  const newValue = parsed.data.newValue;

  if (
    trimmedPath === 'product.name' ||
    trimmedPath === 'product.description'
  ) {
    const [targetProduct] = await db
      .select()
      .from(products)
      .where(
        parsed.data.productId
          ? eq(products.id, parsed.data.productId)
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
    currentContent as unknown as Record<string, unknown>,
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
