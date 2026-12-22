export function resolveServerConfig() {
  const envTrustProxy = process.env.TRUST_PROXY === 'true';
  try {
    const config = useRuntimeConfig();
    return {
      databaseUrl: config.databaseUrl || process.env.DATABASE_URL || '',
      sessionSecret: config.sessionSecret || process.env.SESSION_SECRET || '',
      trustProxy: Boolean(config.trustProxy) || envTrustProxy,
      smsApiKey: config.smsApiKey || process.env.SMS_API_KEY || '',
      smsSender: config.smsSender || process.env.SMS_SENDER || '',
      smsPatternCode: config.smsPatternCode || process.env.SMS_PATTERN_CODE || '',
      smsProvider: (
        config.smsProvider ||
        process.env.SMS_PROVIDER ||
        'kavenegar'
      )
        .trim()
        .toLowerCase(),
    };
  } catch {
    return {
      databaseUrl: process.env.DATABASE_URL || '',
      sessionSecret: process.env.SESSION_SECRET || '',
      trustProxy: envTrustProxy,
      smsApiKey: process.env.SMS_API_KEY || '',
      smsSender: process.env.SMS_SENDER || '',
      smsPatternCode: process.env.SMS_PATTERN_CODE || '',
      smsProvider: (process.env.SMS_PROVIDER || 'kavenegar').trim().toLowerCase(),
    };
  }
}
