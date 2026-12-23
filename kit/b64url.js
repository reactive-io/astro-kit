// Generates Base64URL encoded UUIDs based on RFC 4648
// https://en.wikipedia.org/wiki/Base64#URL_applications
// https://datatracker.ietf.org/doc/html/rfc4648#page-7

// Convert Text into Base64URL
export function toB64url(text) {
  return encode(btoa(text));
}

// Convert Base64URL into Text
export function fromB64url(b64url) {
  return atob(decode(b64url));
}

export function encode(b64) {
  return b64
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

export function decode(b64url) {
  const mod = b64url.length % 4;
  if (mod) b64url += '='.repeat(4 - mod);
  return b64url
    .replace(/-/g, '+')
    .replace(/_/g, '/');
}
