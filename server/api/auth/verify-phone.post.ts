import { eq } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  const input = await readValidatedBody(
    event,
    VerifyPhoneForCheckoutInputSchema,
    'اطلاعات تایید شماره همراه نامعتبر است.',
  );

  const cleanPhone = normalizePhone(input.phone);

  const isOtpValid = await verifyAndConsumeOtpCode(
    cleanPhone,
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
    .where(eq(users.phone, cleanPhone))
    .limit(1);

  let userRow = existing;

  if (!userRow) {
    if (input.isLoginMode) {
      throw createError({
        statusCode: 404,
        statusMessage:
          'این شماره همراه هنوز ثبت‌نام نشده است. لطفاً ابتدا از بخش ثبت‌نام اقدام فرمایید.',
      });
    }

    const fullName =
      `${input.firstName?.trim() || ''} ${input.lastName?.trim() || ''}`.trim();

    if (fullName.length < 2) {
      throw createError({
        statusCode: 400,
        statusMessage: 'نام و نام خانوادگی باید حداقل ۲ حرف باشد.',
      });
    }

    const [inserted] = await db
      .insert(users)
      .values({
        id: generateId('usr'),
        phone: cleanPhone,
        name: fullName,
        birthDate: input.birthDate?.trim() || null,
        address: null,
      })
      .onConflictDoNothing()
      .returning();

    if (inserted) {
      userRow = inserted;
    } else {
      const [refetched] = await db
        .select()
        .from(users)
        .where(eq(users.phone, cleanPhone))
        .limit(1);
      userRow = refetched;
    }
  } else if (!userRow.birthDate && input.birthDate?.trim()) {
    const [updated] = await db
      .update(users)
      .set({ birthDate: input.birthDate.trim(), updatedAt: new Date() })
      .where(eq(users.id, userRow.id))
      .returning();
    if (updated) userRow = updated;
  }

  if (!userRow) {
    throw createError({
      statusCode: 500,
      statusMessage: 'خطا در تایید و ایجاد حساب کاربری.',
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
