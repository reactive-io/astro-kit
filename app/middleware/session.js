import { APP_DEFAULT_TIMEZONE } from 'astro:env/server';

import { getSession } from '@kit/astro/session';

export default async function sessionHandler(context, next) {
  const { isPrerendered, locals, redirect } = context;

  if (isPrerendered) return next();

  if (locals.module?.authenticated ?? true) {
    try {
      const cognito = await getSession(context);
      if (!cognito) throw new Error();

      locals.cognito = cognito;
      locals.timezone = cognito.claims?.zoneinfo ?? APP_DEFAULT_TIMEZONE;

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
