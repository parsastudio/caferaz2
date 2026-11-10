import { eq } from 'drizzle-orm';

export default defineEventHandler(
  async (event): Promise<CheckPhoneResponse> => {
    const body = await readBody(event);
    const parsed = CheckPhoneInputSchema.safeParse(body);

    if (!parsed.success) {
      throw createError({
        statusCode: 400,
        statusMessage:
          parsed.error.issues[0]?.message || 'شماره همراه نامعتبر است.',
      });
    }

    const [userRow] = await db
      .select()
      .from(users)
      .where(eq(users.phone, parsed.data.phone))
      .limit(1);

    return {
      registered: Boolean(userRow),
      user: userRow ? toUserDto(userRow) : null,
    };
  },
);
