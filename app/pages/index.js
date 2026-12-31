export const authenticated = false;

import { hasSession } from '@kit/astro/session';

export async function GET(context) {
  if (hasSession(context)) {
    return context.redirect('/home');
  }
  else {
    return context.redirect('/login');
  }
}
