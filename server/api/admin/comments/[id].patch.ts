import { eq } from 'drizzle-orm';
import { z } from 'zod';

const PatchCommentBodySchema = z.object({
  status: CommentStatusSchema.optional(),
  commentText: z.string().optional(),
});

export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  const commentId = getRouterParam(event, 'id');
  if (!commentId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'شناسه دیدگاه نامعتبر است.',
    });
  }

  const body = await readValidatedBody(
    event,
    PatchCommentBodySchema,
    'پارامتر معتبری برای ویرایش دیدگاه ارسال نشده است.',
  );

  if (body.status !== undefined) {
    const nextStatus = body.status;

    if (nextStatus === 'approved') {
      const [targetComment] = await db
        .select({ parentCommentId: comments.parentCommentId })
        .from(comments)
        .where(eq(comments.id, commentId))
        .limit(1);

      if (!targetComment) {
        throw createError({
          statusCode: 404,
          statusMessage: 'دیدگاه مورد نظر یافت نشد.',
        });
      }

      if (targetComment.parentCommentId) {
        const [parentRow] = await db
          .select({ status: comments.status })
          .from(comments)
          .where(eq(comments.id, targetComment.parentCommentId))
          .limit(1);
        if (!parentRow || parentRow.status !== 'approved') {
          throw createError({
            statusCode: 400,
            statusMessage:
              'ابتدا باید دیدگاه والد را تایید و منتشر کنید تا پاسخ آن قابل انتشار باشد.',
          });
        }
      }
    }

    const [updated] = await db
      .update(comments)
      .set({ status: nextStatus })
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
      message: 'وضعیت دیدگاه با موفقیت تغییر یافت.',
    };
  }

  if (body.commentText !== undefined) {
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
