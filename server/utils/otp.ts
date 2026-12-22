import crypto from 'node:crypto';
import { and, eq, gt, gte, lt, or, desc, sql } from 'drizzle-orm';

/**
 * ارسال کد OTP با رعایت اصل قرمز ۸ (Anti-DoS Rate Limit):
 * محدودیت ارسال روی ترکیب (phone + ip) و سقف کلی IP بررسی می‌شود
 * تا مهاجم نتواند با ارسال درخواست از IP دیگر، شماره موبایل کاربر واقعی را مسدود کند.
 */
function hashOtpCode(phone: string, code: string): string {
  return hmacSha256Hex(getSessionSecret(), `otp:${phone}:${code}`);
}

export async function issueOtpCode(
  rawPhone: string,
  ip: string,
): Promise<{
  success: boolean;
  statusCode?: number;
  error?: string;
  message?: string;
}> {
  const cleanPhone = normalizePhone(rawPhone);
  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const twoMinutesAgo = new Date(now.getTime() - 2 * 60 * 1000);
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  if (Math.random() < 0.1) {
    await db
      .delete(otpRecords)
      .where(
        or(
          lt(otpRecords.createdAt, oneDayAgo),
          and(eq(otpRecords.used, true), lt(otpRecords.expiresAt, oneHourAgo)),
        ),
      );
  }

  // ۱. بررسی سقف کلی درخواست‌های یک IP در ساعت (حداکثر ۴۰ درخواست)
  const [ipUsage] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(otpRecords)
    .where(and(eq(otpRecords.ip, ip), gte(otpRecords.createdAt, oneHourAgo)));

  if ((ipUsage?.count ?? 0) >= 40) {
    return {
      success: false,
      statusCode: 429,
      error:
        'به دلیل تعدد تلاش‌های مشکوک، درخواست از آی‌پی شما به مدت یک ساعت معلق گردید.',
    };
  }

  // ۲. بررسی فاصله زمانی ۱۲۰ ثانیه‌ای روی ترکیب (phone + ip)
  const [lastRecordForIpAndPhone] = await db
    .select()
    .from(otpRecords)
    .where(
      and(
        eq(otpRecords.phone, cleanPhone),
        eq(otpRecords.ip, ip),
        gte(otpRecords.createdAt, twoMinutesAgo),
      ),
    )
    .orderBy(desc(otpRecords.createdAt))
    .limit(1);

  if (lastRecordForIpAndPhone) {
    const elapsedSeconds = Math.floor(
      (now.getTime() - lastRecordForIpAndPhone.createdAt.getTime()) / 1000,
    );
    const remainingSeconds = Math.max(1, 120 - elapsedSeconds);
    return {
      success: false,
      statusCode: 429,
      error: `لطفاً ${remainingSeconds} ثانیه دیگر جهت دریافت مجدد کد تایید شکیبا باشید.`,
    };
  }

  // ۳. بررسی سقف ارسال برای ترکیب (phone + ip) در یک ساعت (حداکثر ۵ بار)
  const [pairUsageLastHour] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(otpRecords)
    .where(
      and(
        eq(otpRecords.phone, cleanPhone),
        eq(otpRecords.ip, ip),
        gte(otpRecords.createdAt, oneHourAgo),
      ),
    );

  if ((pairUsageLastHour?.count ?? 0) >= 5) {
    return {
      success: false,
      statusCode: 429,
      error:
        'ارسال بیش از حد مجاز در ساعت (حداکثر ۵ بار). لطفاً ساعتی دیگر مجدداً تلاش نمایید.',
    };
  }

  const generatedCode = crypto.randomInt(1000, 10000).toString();
  const smsResult = await sendOtpSms(cleanPhone, generatedCode);
  if (!smsResult.success) {
    return {
      success: false,
      statusCode: 502,
      error: smsResult.error || 'خطا در ارسال پیامک کد تایید.',
    };
  }

  const expiresAt = new Date(now.getTime() + 2 * 60 * 1000);
  const hashedCode = hashOtpCode(cleanPhone, generatedCode);

  await db.transaction(async (tx) => {
    await tx
      .update(otpRecords)
      .set({ used: true })
      .where(
        and(
          eq(otpRecords.phone, cleanPhone),
          eq(otpRecords.ip, ip),
          eq(otpRecords.used, false),
        ),
      );

    await tx.insert(otpRecords).values({
      id: generateId('otp'),
      phone: cleanPhone,
      code: hashedCode,
      ip,
      createdAt: now,
      expiresAt,
      used: false,
      attempts: 0,
    });
  });

  const isDevEnv = process.env.NODE_ENV !== 'production';

  return {
    success: true,
    message: isDevEnv
      ? `کد تایید با موفقیت ارسال شد. (کد تستی: ${generatedCode})`
      : 'کد تایید با موفقیت پیامک شد.',
  };
}

/**
 * اعتبارسنجی اتمیک کد OTP درون تراکنش دیتابیس با قفل ردیف (اصل قرمز ۴)
 */
export async function verifyAndConsumeOtpCode(
  rawPhone: string,
  rawCode: string,
  ip?: string,
): Promise<boolean> {
  const cleanPhone = normalizePhone(rawPhone);
  const cleanCode = rawCode.trim();
  const hashedInput = hashOtpCode(cleanPhone, cleanCode);
  const now = new Date();

  return await db.transaction(async (tx) => {
    let record: typeof otpRecords.$inferSelect | undefined;

    if (ip) {
      const [pairRecord] = await tx
        .select()
        .from(otpRecords)
        .where(
          and(
            eq(otpRecords.phone, cleanPhone),
            eq(otpRecords.ip, ip),
            eq(otpRecords.used, false),
            gt(otpRecords.expiresAt, now),
          ),
        )
        .orderBy(desc(otpRecords.createdAt))
        .limit(1)
        .for('update');

      record = pairRecord;
    }

    if (!record && !ip) {
      const [phoneRecord] = await tx
        .select()
        .from(otpRecords)
        .where(
          and(
            eq(otpRecords.phone, cleanPhone),
            eq(otpRecords.used, false),
            gt(otpRecords.expiresAt, now),
          ),
        )
        .orderBy(desc(otpRecords.createdAt))
        .limit(1)
        .for('update');

      record = phoneRecord;
    }

    if (!record) {
      return false;
    }

    const MAX_ATTEMPTS = 5;

    if (record.attempts >= MAX_ATTEMPTS) {
      await tx
        .update(otpRecords)
        .set({ used: true })
        .where(eq(otpRecords.id, record.id));
      return false;
    }

    const isMatch = safeHexEqual(record.code, hashedInput);

    if (isMatch) {
      await tx
        .update(otpRecords)
        .set({ used: true })
        .where(
          ip
            ? and(
                eq(otpRecords.phone, cleanPhone),
                eq(otpRecords.ip, ip),
                eq(otpRecords.used, false),
              )
            : eq(otpRecords.id, record.id),
        );
      return true;
    }

    const nextAttempts = record.attempts + 1;
    await tx
      .update(otpRecords)
      .set({
        attempts: nextAttempts,
        used: nextAttempts >= MAX_ATTEMPTS ? true : record.used,
      })
      .where(eq(otpRecords.id, record.id));

    return false;
  });
}
