export function buildS3Origins({ defaultBucket, extraBuckets = [], region } = {}) {
  const origins = new Set();

  if (defaultBucket && region) {
    origins.add(`https://${defaultBucket}.s3.${region}.amazonaws.com`);
  }

  for (const entry of extraBuckets) {
    const bucket = typeof entry === 'string' ? entry : entry?.bucket;
    const entryRegion = (typeof entry === 'object' && entry?.region) || region;
    if (bucket && entryRegion) {
      origins.add(`https://${bucket}.s3.${entryRegion}.amazonaws.com`);
    }
  }

  return [...origins];
}

export default function createSecurityCspHandler({
  scriptSrc = [],
  styleSrc = [],
  imgSrc = [],
  fontSrc = [],
  connectSrc = [],
  formAction = [],
  frameSrc = [],
  workerSrc = [],
  reportOnly = false,
  isDev = import.meta.env?.DEV ?? false,
} = {}) {
  const workerSources = [...new Set([...(isDev ? ['\'self\'', 'blob:'] : []), ...workerSrc])];

  const directives = [
    'default-src \'self\'',
    'base-uri \'self\'',
    'object-src \'none\'',
    'frame-ancestors \'none\'',
    `frame-src ${frameSrc.length ? frameSrc.join(' ') : '\'none\''}`,
    `worker-src ${workerSources.length ? workerSources.join(' ') : '\'none\''}`,
    `form-action ${['\'self\'', ...formAction].join(' ')}`,
    `script-src ${['\'self\'', ...(isDev ? ['\'unsafe-inline\''] : []), ...scriptSrc].join(' ')}`,
    `style-src ${['\'self\'', ...(isDev ? ['\'unsafe-inline\''] : []), ...styleSrc].join(' ')}`,
    `img-src ${['\'self\'', 'data:', ...imgSrc].join(' ')}`,
    `font-src ${['\'self\'', 'data:', ...fontSrc].join(' ')}`,
    `connect-src ${['\'self\'', ...connectSrc, ...(isDev ? ['ws:', 'wss:'] : [])].join(' ')}`,
  ];

  const cspHeader = reportOnly ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy';
  const cspValue = directives.join('; ');

  const securityHeaders = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    [cspHeader]: cspValue,
  };

  return async function securityCspHandler(context, next) {
    const response = await next();
    const shouldNoStore = !context?.isPrerendered && context?.locals?.module?.authenticated !== false;

    try {
      for (const [name, value] of Object.entries(securityHeaders)) {
        response.headers.set(name, value);
      }
      if (shouldNoStore && !response.headers.has('Cache-Control')) {
        response.headers.set('Cache-Control', 'no-store');
      }
      return response;
    }
    catch {
      // Response.redirect() returns immutable headers; clone with mutable Headers so redirects are covered too.
      const headers = new Headers(response.headers);
      for (const [name, value] of Object.entries(securityHeaders)) {
        headers.set(name, value);
      }
      if (shouldNoStore && !headers.has('Cache-Control')) {
        headers.set('Cache-Control', 'no-store');
      }
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    }
  };
}
