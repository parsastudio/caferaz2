import { eq } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const parsed = LoginUserWithOtpInputSchema.safeParse(body);

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'اطلاعات ناقص است.',
    });
  }

  const isOtpValid = await verifyAndConsumeOtpCode(
    parsed.data.phone,
    parsed.data.otp,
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
    .where(eq(users.phone, parsed.data.phone))
    .limit(1);

  let userRow = existing;
  if (!userRow) {
    const [inserted] = await db
      .insert(users)
      .values({
        id: generateId('usr'),
        phone: parsed.data.phone,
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
