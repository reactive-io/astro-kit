export const authenticated = false;

import { authorizeSession } from '../astro/session.js';
import { redirectMessage } from '../astro/message.js';

export async function GET(context) {
  try {
    await authorizeSession(context);

    return context.redirect('/');
  }
  catch (error) {
    return await redirectMessage(context, {
      title: 'Authentication Error',
      body: error.message,
      link: {
        href: '/login',
        icon: 'arrow-left-circle-fill',
        text: 'Go to Login',
      },
    });
  }
}
