import { APP_DEFAULT_TIMEZONE } from 'astro:env/server';

import { getSession } from '@kit/astro/session';

export default async function sessionHandler(context, next) {
  const { isPrerendered, locals, redirect } = context;

  if (isPrerendered) return next();

  if (locals.module?.authenticated ?? true) {
    try {
      const session = await getSession(context);
      if (!session) throw new Error();

      locals.session = session;
      locals.timezone = session.claims?.zoneinfo ?? APP_DEFAULT_TIMEZONE;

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
