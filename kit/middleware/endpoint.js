import { safeEqual } from '../crypto.js';

const SAFE_HTTP_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export default async function endpointHandler(context, next) {
  if (context.isPrerendered) return next();

  const method = context.request.method.toUpperCase();
  if (SAFE_HTTP_METHODS.has(method)) return next();

  if (context.locals.module?.authenticated === false) return next();

  const astroConfig = await context.session?.get('astro.config');
  const csrfToken = astroConfig?.csrfToken;
  if (!csrfToken || !safeEqual(csrfToken, context.request.headers.get('x-astro-csrf-token'))) {
    return new Response(null, { status: 403 });
  }

  return next();
}
