import { eq } from 'drizzle-orm';
import { z } from 'zod';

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
