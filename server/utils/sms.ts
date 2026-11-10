interface SmsSendResult {
  success: boolean;
  error?: string;
}

function getSmsConfig() {
  try {
    const config = useRuntimeConfig();
    return {
      apiKey: config.smsApiKey || '',
      sender: config.smsSender || '',
      patternCode: config.smsPatternCode || '',
      provider: (config.smsProvider || 'kavenegar').toLowerCase(),
    };
  } catch {
    return {
      apiKey: process.env.SMS_API_KEY || '',
      sender: process.env.SMS_SENDER || '',
      patternCode: process.env.SMS_PATTERN_CODE || '',
      provider: (process.env.SMS_PROVIDER || 'kavenegar').toLowerCase(),
    };
  }
}

export async function sendOtpSms(
  phone: string,
  token: string,
): Promise<SmsSendResult> {
  const { apiKey, sender, patternCode, provider } = getSmsConfig();

  if (process.env.NODE_ENV !== 'production' || !apiKey) {
    return { success: true };
  }

  try {
    if (provider === 'kavenegar') {
      const template = patternCode || 'verify';
      const url = `https://api.kavenegar.com/v1/${apiKey}/verify/lookup.json?receptor=${phone}&token=${token}&template=${template}`;

      const response = await fetch(url, {
        method: 'GET',
        signal: AbortSignal.timeout(6000),
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        return { success: false, error: 'خطا در استعلام وب‌سرویس کاوه‌نگار.' };
      }

      const data = (await response.json()) as { return?: { status?: number } };
      if (data.return?.status === 200) {
        return { success: true };
      }
      return { success: false, error: 'عدم تایید ارسال از سمت درگاه پیامک.' };
    }

    if (provider === 'ippanel' || provider === 'farazsms') {
      const url = 'https://api2.ippanel.com/api/v1/sms/pattern/normal/send';
      const response = await fetch(url, {
        method: 'POST',
        signal: AbortSignal.timeout(6000),
        headers: {
          'Content-Type': 'application/json',
          apikey: apiKey,
        },
        body: JSON.stringify({
          code: patternCode,
          sender: sender || '+983000505',
          recipient: phone,
          variable: { code: token },
        }),
      });

      if (!response.ok) {
        return { success: false, error: 'خطا در ارسال پیامک الگو.' };
      }
      return { success: true };
    }

    const url = 'https://api2.ippanel.com/api/v1/sms/send/webservice/single';
    const message = `کد تایید ورود و ثبت سفارش کافه راز: ${token}`;
    const response = await fetch(url, {
      method: 'POST',
      signal: AbortSignal.timeout(6000),
      headers: {
        'Content-Type': 'application/json',
        apikey: apiKey,
      },
      body: JSON.stringify({
        recipient: [phone],
        sender,
        message,
      }),
    });

    if (!response.ok) {
      return { success: false, error: 'خطا در ارسال پیامک مستقیم.' };
    }
    return { success: true };
  } catch {
    return {
      success: false,
      error: 'ارتباط با مرکز ارسال پیامک برقرار نشد.',
    };
  }
}
