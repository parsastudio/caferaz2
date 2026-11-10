import { eq } from 'drizzle-orm';
import { createError, readBody } from 'h3';
import { db } from '../../db';
import { comments, users } from '../../db/schema';
import { generateId } from '../../utils/crypto';
import { isAdminAuthenticated } from '../../utils/session';
import { SubmitCommentInputSchema, type CommentDto } from '~/domain/comment.schema';
import { normalizePhone } from '~/core/normalizers';

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const parsed = SubmitCommentInputSchema.safeParse(body);

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage:
        parsed.error.issues[0]?.message || 'اطلاعات دیدگاه معتبر نیست.',
    });
  }

  const input = parsed.data;
  const isAdmin = isAdminAuthenticated(event);
  const status = isAdmin ? 'approved' : 'pending';

  let userId: string | null = null;
  if (input.phone) {
    const cleanPhone = normalizePhone(input.phone);
    const [userRow] = await db
      .select()
      .from(users)
      .where(eq(users.phone, cleanPhone))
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
      parentCommentId: input.parentId ?? null,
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
