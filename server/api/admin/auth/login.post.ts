import { eq } from 'drizzle-orm';
import { createError, readBody } from 'h3';
import { db } from '../../../db';
import { options } from '../../../db/schema';
import { verifyPassword } from '../../../utils/crypto';
import { setAdminSessionCookie } from '../../../utils/session';
import { resolveGlobalStatusBarData } from '../../../utils/auth-status';
import { AdminLoginInputSchema } from '~/domain/auth.schema';

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const parsed = AdminLoginInputSchema.safeParse(body);

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'اطلاعات ورود ناقص است.',
    });
  }

  const [credRow] = await db
    .select()
    .from(options)
    .where(eq(options.key, 'admin_credentials'))
    .limit(1);

  const storedCreds = credRow?.value as
    | { username?: string; passwordHash?: string }
    | undefined;

  if (!storedCreds?.username || !storedCreds?.passwordHash) {
    throw createError({
      statusCode: 401,
      statusMessage: 'تنظیمات امنیتی ادمین در دیتابیس یافت نشد.',
    });
  }

  const isUserMatch = parsed.data.username.trim() === storedCreds.username;
  const isPassMatch = verifyPassword(
    parsed.data.password,
    storedCreds.passwordHash,
  );

  if (!isUserMatch || !isPassMatch) {
    throw createError({
      statusCode: 401,
      statusMessage: 'نام کاربری یا رمز عبور اشتباه است.',
    });
  }

  setAdminSessionCookie(event);
  const authStatus = await resolveGlobalStatusBarData(event);

  return {
    success: true,
    authStatus,
  };
});
