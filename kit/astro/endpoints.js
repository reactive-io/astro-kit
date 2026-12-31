import { stringify } from 'devalue';

import { safeEqual } from '../crypto.js';

export async function verifyCsrf({ session, request }, { header = 'x-csrf-token' } = {}) {
  const astroConfig = await session?.get('astro.config');
  const csrfToken = astroConfig?.csrfToken;
  return Boolean(csrfToken && safeEqual(csrfToken, request.headers.get(header)));
}

export function response(body) {
  return new Response(stringify(body), {
    headers: {
      'content-type': 'application/json+devalue',
    },
  });
}

export function responseJSON(body) {
  return new Response(JSON.stringify(body), {
    headers: {
      'content-type': 'application/json',
    },
  });
}

export function responseCode(code) {
  return new Response(null, {
    status: code,
  });
}
