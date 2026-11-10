import { eq } from 'drizzle-orm';
import { createError, getRouterParam, readBody } from 'h3';
import { db } from '../../../db';
import { comments } from '../../../db/schema';
import { requireAdminAuth } from '../../../utils/session';
import { resolveGlobalStatusBarData } from '../../../utils/auth-status';
import {
  CommentStatusSchema,
  EditCommentInputSchema,
} from '~/domain/comment.schema';

export default defineEventHandler(async (event) => {
  requireAdminAuth(event);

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

    await db
      .update(comments)
      .set({ status: parsedStatus.data })
      .where(eq(comments.id, commentId));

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

    await db
      .update(comments)
      .set({ commentText: parsedEdit.data.commentText })
      .where(eq(comments.id, commentId));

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
