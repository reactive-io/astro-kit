import { APP_DEFAULT_TIMEZONE } from 'astro:env/server';

import { ddbCookieName, getSession } from '@kit/aws/dynamodb-session';

export default async function sessionHandler({ isPrerendered, locals, cookies, redirect }, next) {
  if (isPrerendered) return next();

  if (locals.module?.authenticated ?? true) {
    try {
      const sessionID = cookies.get(ddbCookieName)?.value;
      // Browser session not found
      if (!sessionID) throw new Error();

      const session = await getSession(sessionID);
      // Server session not found
      if (!session.user) throw new Error();

      const user = session.claims;

      locals.user = { ...session.claims, id: session.user, timezone: user.timezone || APP_DEFAULT_TIMEZONE };
      locals.session = session;

      return next();
    }
    catch (error) {
      if (error.message) {
        const params = new URLSearchParams();
        params.append('title', 'Login Error');
        params.append('message', error.message);
        return redirect('/message?' + params);
      }
      else {
        return redirect('/login');
      }
    }
  }
  else {
    return next();
  }
}
