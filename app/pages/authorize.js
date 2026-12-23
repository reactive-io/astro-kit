export const authenticated = false;

import { authorizeSession } from '@kit/astro/session';

export async function GET(context) {
  try {
    await authorizeSession(context);

    return context.redirect('/');
  }
  catch (error) {
    const params = new URLSearchParams();
    params.append('title', 'Authentication Error');
    params.append('message', error.message);

    return context.redirect(`/message?${params}`);
  }
}
