import { eq } from 'drizzle-orm';

export default defineEventHandler(
  async (event): Promise<CheckPhoneResponse> => {
    enforceRateLimit(event, {
      prefix: 'check_phone',
      maxAttempts: 20,
      windowMs: 10 * 60 * 1000,
    });

    const input = await readValidatedBody(
      event,
      CheckPhoneInputSchema,
      'شماره همراه نامعتبر است.',
    );

    const [userRow] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.phone, input.phone))
      .limit(1);

    return {
      registered: Boolean(userRow),
      user: null,
    };
  },
);
