import { eq } from 'drizzle-orm';
import { createError, readBody } from 'h3';
import { db } from '../../db';
import { users } from '../../db/schema';
import { toUserDto } from '../../utils/dto-mappers';
import {
  CheckPhoneInputSchema,
  type CheckPhoneResponse,
} from '~/domain/auth.schema';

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
