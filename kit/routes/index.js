export const authenticated = false;

import { hasSession } from '../astro/session.js';

export async function GET(context) {
  if (hasSession(context)) {
    return context.redirect('/home');
  }
  else {
    return context.redirect('/login');
  }
}
