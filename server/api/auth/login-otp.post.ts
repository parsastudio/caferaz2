import { eq } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  const input = await readValidatedBody(
    event,
    LoginUserWithOtpInputSchema,
    'اطلاعات ناقص است.',
  );

  const isOtpValid = await verifyAndConsumeOtpCode(
    input.phone,
    input.otp,
    getClientIp(event),
  );

  if (!isOtpValid) {
    throw createError({
      statusCode: 401,
      statusMessage:
        'کد تایید وارد شده نادرست، منقضی یا بیش از حد مجاز امتحان شده است.',
    });
  }

  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.phone, input.phone))
    .limit(1);

  if (!existing) {
    throw createError({
      statusCode: 404,
      statusMessage:
        'این شماره همراه هنوز ثبت‌نام نشده است. لطفاً ابتدا از بخش ثبت‌نام اقدام فرمایید.',
    });
  }
  const userRow = existing;

  setUserSessionCookie(event, userRow.phone);
  const authStatus = await resolveGlobalStatusBarData(event, {
    forceUserPhone: userRow.phone,
  });

  return {
    success: true,
    user: toUserDto(userRow),
    authStatus,
  };
});
