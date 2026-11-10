import { eq } from 'drizzle-orm';
import { createError, readBody } from 'h3';
import { z } from 'zod';
import { db } from '../../../db';
import { options } from '../../../db/schema';
import { verifyPassword } from '../../../utils/crypto';
import { getClientIp, setAdminSessionCookie } from '../../../utils/session';
import { resolveGlobalStatusBarData } from '../../../utils/auth-status';
import { AdminLoginInputSchema } from '~/domain/auth.schema';

const StoredAdminCredsSchema = z.object({
  username: z.string(),
  passwordHash: z.string(),
});

const loginAttemptBucket = new Map<
  string,
  { count: number; windowStart: number }
>();

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS_PER_PAIR = 5;
const MAX_ATTEMPTS_PER_IP = 15;

function checkAdminLoginRateLimit(ip: string, username: string): void {
  const now = Date.now();
  for (const [key, entry] of loginAttemptBucket.entries()) {
    if (now - entry.windowStart > WINDOW_MS) {
      loginAttemptBucket.delete(key);
    }
  }

  const ipEntry = loginAttemptBucket.get(`ip:${ip}`);
  const pairEntry = loginAttemptBucket.get(`pair:${ip}:${username}`);

  if (
    (ipEntry && ipEntry.count >= MAX_ATTEMPTS_PER_IP) ||
    (pairEntry && pairEntry.count >= MAX_ATTEMPTS_PER_PAIR)
  ) {
    throw createError({
      statusCode: 429,
      statusMessage:
        'تعداد تلاش‌های ناموفق بیش از حد مجاز است. لطفاً ۱۵ دقیقه دیگر تلاش کنید.',
    });
  }
}

function recordFailedAdminLogin(ip: string, username: string): void {
  const now = Date.now();
  const keys = [`ip:${ip}`, `pair:${ip}:${username}`];

  for (const key of keys) {
    const existing = loginAttemptBucket.get(key);
    if (!existing || now - existing.windowStart > WINDOW_MS) {
      loginAttemptBucket.set(key, { count: 1, windowStart: now });
    } else {
      existing.count += 1;
    }
  }
}

function clearAdminLoginFailures(ip: string, username: string): void {
  loginAttemptBucket.delete(`pair:${ip}:${username}`);
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const parsed = AdminLoginInputSchema.safeParse(body);

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'اطلاعات ورود ناقص است.',
    });
  }

  const cleanUsername = parsed.data.username.trim();
  const ip = getClientIp(event);

  checkAdminLoginRateLimit(ip, cleanUsername);

  const [credRow] = await db
    .select()
    .from(options)
    .where(eq(options.key, 'admin_credentials'))
    .limit(1);

  const parsedCreds = StoredAdminCredsSchema.safeParse(credRow?.value);

  if (!parsedCreds.success) {
    throw createError({
      statusCode: 401,
      statusMessage: 'تنظیمات امنیتی ادمین در دیتابیس یافت نشد.',
    });
  }

  const storedCreds = parsedCreds.data;
  const isUserMatch = cleanUsername === storedCreds.username;
  const isPassMatch = verifyPassword(
    parsed.data.password,
    storedCreds.passwordHash,
  );

  if (!isUserMatch || !isPassMatch) {
    recordFailedAdminLogin(ip, cleanUsername);
    throw createError({
      statusCode: 401,
      statusMessage: 'نام کاربری یا رمز عبور اشتباه است.',
    });
  }

  clearAdminLoginFailures(ip, cleanUsername);
  setAdminSessionCookie(event);
  const authStatus = await resolveGlobalStatusBarData(event);

  return {
    success: true,
    authStatus,
  };
});
