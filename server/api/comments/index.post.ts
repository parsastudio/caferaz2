import { and, eq, isNull } from 'drizzle-orm';

const RESERVED_SUPPORT_NAMES = ['پشتیبان', 'ادمین', 'مدیریت', 'کافه راز'];

export default defineEventHandler(async (event) => {
  const input = await readValidatedBody(
    event,
    SubmitCommentInputSchema,
    'اطلاعات دیدگاه معتبر نیست.',
  );
  const isAdmin = await isAdminAuthenticated(event);

  if (!isAdmin) {
    enforceRateLimit(event, {
      prefix: 'comment_post',
      maxAttempts: 5,
      windowMs: 10 * 60 * 1000,
      message: 'تعداد دیدگاه‌های ارسالی بیش از حد مجاز است. لطفاً کمی بعد تلاش کنید.',
    });

    const lowerName = input.firstName.trim();
    if (RESERVED_SUPPORT_NAMES.some((reserved) => lowerName.includes(reserved))) {
      throw createError({
        statusCode: 400,
        statusMessage: 'استفاده از عنوان پشتیبانی یا نام فروشگاه مجاز نیست.',
      });
    }
  }

  const [productRow] = await db
    .select({ id: products.id })
    .from(products)
    .where(
      and(
        eq(products.id, input.productId),
        isNull(products.deletedAt),
        eq(products.isActive, true),
      ),
    )
    .limit(1);

  if (!productRow) {
    throw createError({
      statusCode: 404,
      statusMessage: 'محصول مورد نظر یافت نشد.',
    });
  }

  let effectiveParentId: string | null = null;
  if (input.parentId) {
    const [parentRow] = await db
      .select({
        id: comments.id,
        productId: comments.productId,
        status: comments.status,
        parentCommentId: comments.parentCommentId,
      })
      .from(comments)
      .where(eq(comments.id, input.parentId))
      .limit(1);

    if (
      !parentRow ||
      parentRow.productId !== productRow.id ||
      (!isAdmin && parentRow.status !== 'approved')
    ) {
      throw createError({
        statusCode: 400,
        statusMessage: 'دیدگاه والد معتبر نیست یا هنوز تایید نشده است.',
      });
    }

    effectiveParentId = parentRow.parentCommentId ?? parentRow.id;
  }

  const status = isAdmin ? 'approved' : 'pending';

  let userId: string | null = null;
  const sessionPhone = getAuthenticatedUserPhone(event);
  if (sessionPhone) {
    const [userRow] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.phone, normalizePhone(sessionPhone)))
      .limit(1);
    if (userRow) {
      userId = userRow.id;
    }
  }

  const [inserted] = await db
    .insert(comments)
    .values({
      id: generateId('comm'),
      productId: input.productId,
      userId,
      firstName: input.firstName,
      lastName: null,
      rating: input.parentId ? null : (input.rating ?? 5),
      commentText: input.commentText,
      status,
      parentCommentId: effectiveParentId,
    })
    .returning();

  if (!inserted) {
    throw createError({
      statusCode: 500,
      statusMessage: 'خطا در ثبت دیدگاه.',
    });
  }

  const commentDto: CommentDto = {
    id: inserted.id,
    productId: inserted.productId ?? undefined,
    firstName: inserted.firstName ?? input.firstName,
    rating: inserted.rating,
    commentText: inserted.commentText,
    createdAt: inserted.createdAt.toISOString(),
    status: inserted.status,
    parentCommentId: inserted.parentCommentId,
    replies: [],
  };

  return {
    success: true,
    message: isAdmin
      ? 'پاسخ پشتیبان با موفقیت تایید و منتشر گردید.'
      : 'دیدگاه شما ثبت گردید و پس از بازبینی منتشر خواهد شد.',
    comment: commentDto,
  };
});
