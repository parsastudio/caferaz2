import { setHeader } from 'h3';
import { getSiteContentFromDb } from '../utils/options-repository';
import { resolveGlobalStatusBarData } from '../utils/auth-status';

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'no-store');

  const [siteContent, authStatus] = await Promise.all([
    getSiteContentFromDb(),
    resolveGlobalStatusBarData(event),
  ]);

  return {
    siteContent,
    authStatus,
  };
});
