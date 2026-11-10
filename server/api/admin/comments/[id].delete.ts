import { eq, or } from 'drizzle-orm';
import { createError, getRouterParam } from 'h3';
import { db } from '../../../db';
import { comments } from '../../../db/schema';
import { requireAdminAuth } from '../../../utils/session';
import { resolveGlobalStatusBarData } from '../../../utils/auth-status';

export default defineEventHandler(async (event) => {
  requireAdminAuth(event);

  const commentId = getRouterParam(event, 'id');
  if (!commentId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'شناسه دیدگاه نامعتبر است.',
    });
  }

  await db
    .delete(comments)
    .where(
      or(eq(comments.id, commentId), eq(comments.parentCommentId, commentId)),
    );
  const authStatus = await resolveGlobalStatusBarData(event);

  return {
    success: true,
    message: 'دیدگاه با موفقیت حذف گردید.',
    authStatus,
  };
});
