import { eq } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const parentId = getRouterParam(event, 'id');
  if (!parentId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'شناسه دیدگاه والد نامعتبر است.',
    });
  }

  const input = await readValidatedBody(
    event,
    SubmitCommentInputSchema,
    'اطلاعات پاسخ معتبر نیست.',
  );

  const [parentRow] = await db
    .select({
      id: comments.id,
      productId: comments.productId,
      parentCommentId: comments.parentCommentId,
    })
    .from(comments)
    .where(eq(comments.id, parentId))
    .limit(1);

  if (!parentRow) {
    throw createError({
      statusCode: 404,
      statusMessage: 'دیدگاه والد یافت نشد.',
    });
  }

  const effectiveParentId = parentRow.parentCommentId ?? parentRow.id;
  const targetProductId = parentRow.productId ?? input.productId;
  const [inserted] = await db
    .insert(comments)
    .values({
      id: generateId('comm'),
      productId: targetProductId,
      userId: null,
      firstName: input.firstName,
      lastName: null,
      rating: null,
      commentText: input.commentText,
      status: 'approved',
      parentCommentId: effectiveParentId,
    })
    .returning();

  if (!inserted) {
    throw createError({
      statusCode: 500,
      statusMessage: 'خطا در ثبت پاسخ مدیریت.',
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
    message: 'پاسخ پشتیبان با موفقیت تایید و منتشر گردید.',
    comment: commentDto,
  };
});
