import { APP_DEFAULT_TIMEZONE } from 'astro:env/server';

import { getCognitoSession } from 'astro-kit/astro/session';

export default async function sessionHandler(context, next) {
  const { isPrerendered, locals, redirect } = context;

  if (isPrerendered) return next();

  if (locals.module?.authenticated ?? true) {
    const cognito = await getCognitoSession(context);
    if (!cognito) return redirect('/login');

    locals.cognito = cognito;
    locals.timezone = cognito.claims?.zoneinfo ?? APP_DEFAULT_TIMEZONE;
  }

  return next();
}
