import { createError, readBody } from 'h3';
import { SendOtpInputSchema } from '~/domain/auth.schema';
import { getClientIp, verifyFormToken } from '../../utils/session';
import { issueOtpCode } from '../../utils/otp';

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const parsed = SendOtpInputSchema.safeParse(body);

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage:
        parsed.error.issues[0]?.message ||
        'شماره همراه یا توکن امنیتی نامعتبر است.',
    });
  }

  // تله Honeypot برای مسدودسازی خاموش ربات‌ها
  if (parsed.data.honeypot && parsed.data.honeypot.trim().length > 0) {
    return {
      success: true,
      message: 'کد تایید با موفقیت ارسال شد.',
    };
  }

  const isValidTiming = verifyFormToken(parsed.data.formToken, 1000);
  if (!isValidTiming) {
    throw createError({
      statusCode: 400,
      statusMessage:
        'درخواست نامعتبر یا منقضی شده است. لطفاً دوباره تلاش فرمایید.',
    });
  }

  const ip = getClientIp(event);
  const otpResult = await issueOtpCode(parsed.data.phone, ip);

  if (!otpResult.success) {
    throw createError({
      statusCode: 429,
      statusMessage: otpResult.error || 'خطا در ارسال کد تایید پیامکی.',
    });
  }

  return {
    success: true,
    message: otpResult.message || 'کد تایید با موفقیت ارسال شد.',
  };
});
