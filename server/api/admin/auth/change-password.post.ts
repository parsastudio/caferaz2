export default defineEventHandler(async (event) => {
  await requireAdminAuth(event);

  enforceRateLimit(event, {
    prefix: 'admin_change_password',
    maxAttempts: 5,
    windowMs: 15 * 60 * 1000,
  });

  const input = await readValidatedBody(
    event,
    UpdateAdminPasswordInputSchema,
    'اطلاعات ارسالی نامعتبر است.',
  );

  if (input.oldPass === input.newPass) {
    throw createError({
      statusCode: 400,
      statusMessage: 'رمز عبور جدید نباید با رمز عبور فعلی یکسان باشد.',
    });
  }

  const storedCreds = await getAdminCredentialsFromDb();

  if (!storedCreds) {
    throw createError({
      statusCode: 404,
      statusMessage: 'تنظیمات ادمین یافت نشد.',
    });
  }

  const isOldValid = await verifyPasswordAsync(
    input.oldPass,
    storedCreds.passwordHash,
  );
  if (!isOldValid) {
    throw createError({
      statusCode: 400,
      statusMessage: 'رمز عبور فعلی نادرست است.',
    });
  }

  const updatedCreds: StoredAdminCreds = {
    username: storedCreds.username,
    passwordHash: await hashPasswordAsync(input.newPass),
    sessionVersion: generateId('sv'),
  };

  await saveAdminCredentialsToDb(updatedCreds);
  setAdminSessionCookie(event, updatedCreds);

  return {
    success: true,
    message: 'رمز عبور مدیریت با موفقیت تغییر یافت و سایر نشست‌ها باطل شدند.',
  };
});
