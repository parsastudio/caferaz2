import { eq } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const commentId = getRouterParam(event, 'id');
  if (!commentId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'شناسه دیدگاه نامعتبر است.',
    });
  }

  const body = await readBody(event);

  if (body?.status !== undefined) {
    const parsedStatus = CommentStatusSchema.safeParse(body.status);
    if (!parsedStatus.success) {
      throw createError({
        statusCode: 400,
        statusMessage: 'وضعیت دیدگاه نامعتبر است.',
      });
    }

    const [updated] = await db
      .update(comments)
      .set({ status: parsedStatus.data })
      .where(eq(comments.id, commentId))
      .returning({ id: comments.id });

    if (!updated) {
      throw createError({
        statusCode: 404,
        statusMessage: 'دیدگاه مورد نظر یافت نشد.',
      });
    }

    const authStatus = await resolveGlobalStatusBarData(event);
    return {
      success: true,
      message: 'وضعیت دیدگاه با موفقیت تغییر یافت.',
      authStatus,
    };
  }

  if (body?.commentText !== undefined) {
    const parsedEdit = EditCommentInputSchema.safeParse({
      commentId,
      commentText: body.commentText,
    });

    if (!parsedEdit.success) {
      throw createError({
        statusCode: 400,
        statusMessage:
          parsedEdit.error.issues[0]?.message || 'متن دیدگاه نامعتبر است.',
      });
    }

    const [updated] = await db
      .update(comments)
      .set({ commentText: parsedEdit.data.commentText })
      .where(eq(comments.id, commentId))
      .returning({ id: comments.id });

    if (!updated) {
      throw createError({
        statusCode: 404,
        statusMessage: 'دیدگاه مورد نظر یافت نشد.',
      });
    }

    return {
      success: true,
      message: 'متن دیدگاه با موفقیت ویرایش شد.',
    };
  }

  throw createError({
    statusCode: 400,
    statusMessage: 'پارامتر معتبری برای ویرایش دیدگاه ارسال نشده است.',
  });
});
