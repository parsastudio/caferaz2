export default defineEventHandler(async (event) => {
  requireAdminAuth(event);

  const input = await readValidatedBody(
    event,
    UpdateAdminPasswordInputSchema,
    'اطلاعات ارسالی نامعتبر است.',
  );

  const storedCreds = await getAdminCredentialsFromDb();

  if (!storedCreds) {
    throw createError({
      statusCode: 404,
      statusMessage: 'تنظیمات ادمین یافت نشد.',
    });
  }

  const isOldValid = verifyPassword(input.oldPass, storedCreds.passwordHash);
  if (!isOldValid) {
    throw createError({
      statusCode: 400,
      statusMessage: 'رمز عبور فعلی نادرست است.',
    });
  }

  await saveAdminCredentialsToDb({
    username: storedCreds.username,
    passwordHash: hashPassword(input.newPass),
  });

  return {
    success: true,
    message: 'رمز عبور مدیریت با موفقیت تغییر یافت.',
  };
});
