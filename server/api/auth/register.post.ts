import { eq } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  const input = await readValidatedBody(    event,
    RegisterUserInputSchema,
    'اطلاعات ثبت‌نام ناقص است.',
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

  const cleanBirthDate = input.birthDate?.trim() || null;
  const [existingUser] = await db
    .select({ id: users.id, birthDate: users.birthDate })
    .from(users)
    .where(eq(users.phone, input.phone))
    .limit(1);

  const [userRow] = await db
    .insert(users)
    .values({
      id: generateId('usr'),
      phone: input.phone,
      name: input.name,
      address: input.address,
      birthDate: cleanBirthDate,
    })
    .onConflictDoUpdate({
      target: users.phone,
      set: {
        name: input.name,
        address: input.address,
        birthDate: existingUser?.birthDate || cleanBirthDate,
        updatedAt: new Date(),
      },
    })
    .returning();

  if (!userRow) {
    throw createError({
      statusCode: 500,
      statusMessage: 'خطا در ایجاد حساب کاربری.',
    });
  }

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
