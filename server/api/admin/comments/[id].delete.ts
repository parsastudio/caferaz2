import { eq } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  requireAdminAuth(event);

  const commentId = getRouterParam(event, 'id');
  if (!commentId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'شناسه دیدگاه نامعتبر است.',
    });
  }

  await db.delete(comments).where(eq(comments.id, commentId));

  const authStatus = await resolveGlobalStatusBarData(event);

  return {
    success: true,
    message: 'دیدگاه با موفقیت حذف گردید.',
    authStatus,
  };
});
