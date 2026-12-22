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

  const [deleted] = await db
    .delete(comments)
    .where(eq(comments.id, commentId))
    .returning({ id: comments.id });

  if (!deleted) {
    throw createError({
      statusCode: 404,
      statusMessage: 'دیدگاه مورد نظر یافت نشد.',
    });
  }

  const authStatus = await resolveGlobalStatusBarData(event);

  return {
    success: true,
    message: 'دیدگاه با موفقیت حذف گردید.',
    authStatus,
  };
});
