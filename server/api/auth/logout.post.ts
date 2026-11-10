import { clearUserSessionCookie } from '../../utils/session';
import { resolveGlobalStatusBarData } from '../../utils/auth-status';

export default defineEventHandler(async (event) => {
  clearUserSessionCookie(event);
  const authStatus = await resolveGlobalStatusBarData(event);
  return {
    success: true,
    authStatus,
  };
});
