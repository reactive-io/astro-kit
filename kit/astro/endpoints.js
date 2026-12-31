import { stringify } from 'devalue';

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
