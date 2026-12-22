export default defineEventHandler((event) => {
  setHeader(event, 'Cache-Control', 'no-store');
  enforceRateLimit(event, {
    prefix: 'form_token',
    maxAttempts: 30,
    windowMs: 10 * 60 * 1000,
  });
  return {
    token: createFormToken('otp_challenge'),
  };
});
