export default defineEventHandler((event) => {
  setHeader(event, 'Cache-Control', 'no-store');
  return {
    token: createFormToken('otp_challenge'),
  };
});
