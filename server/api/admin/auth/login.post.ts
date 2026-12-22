const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS_PER_PAIR = 5;
const MAX_ATTEMPTS_PER_IP = 15;

export default defineEventHandler(async (event) => {
  const input = await readValidatedBody(
    event,
    AdminLoginInputSchema,
    'اطلاعات ورود ناقص است.',
  );

  const cleanUsername = input.username.trim();
  const ip = getClientIp(event);
  const ipKey = `admin_login_ip:${ip}`;
  const pairKey = `admin_login_pair:${ip}:${cleanUsername}`;

  if (
    isRateLimited(ipKey, MAX_ATTEMPTS_PER_IP, WINDOW_MS) ||
    isRateLimited(pairKey, MAX_ATTEMPTS_PER_PAIR, WINDOW_MS)
  ) {
    throw createError({
      statusCode: 429,
      statusMessage:
        'تعداد تلاش‌های ناموفق بیش از حد مجاز است. لطفاً ۱۵ دقیقه دیگر تلاش کنید.',
    });
  }

  const storedCreds = await getAdminCredentialsFromDb();

  if (!storedCreds) {
    throw createError({
      statusCode: 401,
      statusMessage: 'تنظیمات امنیتی ادمین در دیتابیس یافت نشد.',
    });
  }

  const isUserMatch = safeStringEqual(cleanUsername, storedCreds.username);
  const isPassMatch = await verifyPasswordAsync(
    input.password,
    storedCreds.passwordHash,
  );

  if (!isUserMatch || !isPassMatch) {
    recordRateLimitHit(ipKey, WINDOW_MS);
    recordRateLimitHit(pairKey, WINDOW_MS);
    throw createError({
      statusCode: 401,
      statusMessage: 'نام کاربری یا رمز عبور اشتباه است.',
    });
  }

  resetRateLimit(pairKey);
  setAdminSessionCookie(event, storedCreds);
  const authStatus = await resolveGlobalStatusBarData(event, {
    forceAdmin: true,
  });

  return {
    success: true,
    authStatus,
  };
});
