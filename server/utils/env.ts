export function resolveServerConfig() {
  const envTrustProxy = process.env.TRUST_PROXY === 'true';
  const envMaxUploadMb = Number(process.env.MAX_UPLOAD_MB);
  const fallbackMaxUploadMb =
    Number.isFinite(envMaxUploadMb) && envMaxUploadMb >= 1 && envMaxUploadMb <= 20
      ? Math.floor(envMaxUploadMb)
      : 5;

  try {
    const config = useRuntimeConfig();
    const cfgMaxUploadMb = Number(config.maxUploadMb);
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
      uploadDir: (config.uploadDir || process.env.UPLOAD_DIR || '').trim(),
      maxUploadMb:
        Number.isFinite(cfgMaxUploadMb) &&
        cfgMaxUploadMb >= 1 &&
        cfgMaxUploadMb <= 20
          ? Math.floor(cfgMaxUploadMb)
          : fallbackMaxUploadMb,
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
      uploadDir: (process.env.UPLOAD_DIR || '').trim(),
      maxUploadMb: fallbackMaxUploadMb,
    };
  }
}
