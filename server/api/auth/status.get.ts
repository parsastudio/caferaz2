export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'no-store');
  const status = await resolveGlobalStatusBarData(event);
  return { status };
});
