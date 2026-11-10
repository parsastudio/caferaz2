import { setHeader } from 'h3';
import { createFormToken } from '../../utils/session';

export default defineEventHandler((event) => {
  setHeader(event, 'Cache-Control', 'no-store');
  return {
    token: createFormToken('otp_challenge'),
  };
});
