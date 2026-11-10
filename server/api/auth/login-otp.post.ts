import { eq } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  const input = await readValidatedBody(
    event,
    LoginUserWithOtpInputSchema,
    'اطلاعات ناقص است.',
  );

  const isOtpValid = await verifyAndConsumeOtpCode(input.phone, input.otp);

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

  let userRow = existing;
  if (!userRow) {
    const [inserted] = await db
      .insert(users)
      .values({
        id: generateId('usr'),
        phone: input.phone,
        name: 'کاربر کافه راز',
      })
      .returning();
    userRow = inserted!;
  }

  setUserSessionCookie(event, userRow.phone);
  const authStatus = await resolveGlobalStatusBarData(event);

  return {
    success: true,
    user: toUserDto(userRow),
    authStatus,
  };
});
