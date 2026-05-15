import { stringify } from 'devalue';

export function lookupQuery(searchParams) {
  return searchParams.get('q')
    // Change capital letters to lowercase letters.
    .toLowerCase()
    // Change non-letter or non-number characters to spaces.
    .replaceAll(/[^a-z0-9]/g, ' ')
    // Remove any duplicate spaces.
    .replaceAll(/\s+/g, ' ')
    // Remove any leading or trailing spaces.
    .trim();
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
