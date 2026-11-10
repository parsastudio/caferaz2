import { eq } from 'drizzle-orm';
import { createError, readBody } from 'h3';
import { z } from 'zod';
import { db } from '../../../db';
import { options } from '../../../db/schema';
import { hashPassword, verifyPassword } from '../../../utils/crypto';
import { requireAdminAuth } from '../../../utils/session';
import { UpdateAdminPasswordInputSchema } from '~/domain/auth.schema';

const StoredAdminCredsSchema = z.object({
  username: z.string(),
  passwordHash: z.string(),
});

export default defineEventHandler(async (event) => {
  requireAdminAuth(event);

  const body = await readBody(event);
  const parsed = UpdateAdminPasswordInputSchema.safeParse(body);

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage:
        parsed.error.issues[0]?.message || 'اطلاعات ارسالی نامعتبر است.',
    });
  }

  const [credRow] = await db
    .select()
    .from(options)
    .where(eq(options.key, 'admin_credentials'))
    .limit(1);

  const parsedCreds = StoredAdminCredsSchema.safeParse(credRow?.value);

  if (!parsedCreds.success) {
    throw createError({
      statusCode: 404,
      statusMessage: 'تنظیمات ادمین یافت نشد.',
    });
  }

  const storedCreds = parsedCreds.data;

  const isOldValid = verifyPassword(
    parsed.data.oldPass,
    storedCreds.passwordHash,
  );
  if (!isOldValid) {
    throw createError({
      statusCode: 400,
      statusMessage: 'رمز عبور فعلی نادرست است.',
    });
  }

  const updatedCreds = {
    username: storedCreds.username,
    passwordHash: hashPassword(parsed.data.newPass),
  };

  await db
    .insert(options)
    .values({
      key: 'admin_credentials',
      value: updatedCreds,
    })
    .onConflictDoUpdate({
      target: options.key,
      set: { value: updatedCreds },
    });

  return {
    success: true,
    message: 'رمز عبور مدیریت با موفقیت تغییر یافت.',
  };
});
