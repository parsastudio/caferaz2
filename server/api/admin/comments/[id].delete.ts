import { inArray } from 'drizzle-orm';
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

  await db.transaction(async (tx) => {
    const allRows = await tx
      .select({ id: comments.id, parentCommentId: comments.parentCommentId })
      .from(comments);

    const idsToDelete = new Set<string>([commentId]);
    let added = true;

    while (added) {
      added = false;
      for (const row of allRows) {
        if (
          row.parentCommentId &&
          idsToDelete.has(row.parentCommentId) &&
          !idsToDelete.has(row.id)
        ) {
          idsToDelete.add(row.id);
          added = true;
        }
      }
    }

    await tx
      .delete(comments)
      .where(inArray(comments.id, Array.from(idsToDelete)));
  });

  const authStatus = await resolveGlobalStatusBarData(event);

  return {
    success: true,
    message: 'دیدگاه با موفقیت حذف گردید.',
    authStatus,
  };
});
