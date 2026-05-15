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

import test from 'node:test';
import assert from 'node:assert';

test('toB64url', () => {
  const actual = toB64url('Hello, World!');
  const expected = 'SGVsbG8sIFdvcmxkIQ';
  assert.strictEqual(actual, expected);
});

test('fromB64url', () => {
  const actual = fromB64url('SGVsbG8sIFdvcmxkIQ');
  const expected = 'Hello, World!';
  assert.strictEqual(actual, expected);
});

test('encode', () => {
  const actual = encode('SGVsbG8sIFdvcmxkIQxx+/==');
  const expected = 'SGVsbG8sIFdvcmxkIQxx-_';
  assert.strictEqual(actual, expected);
});

test('decode', () => {
  const actual = decode('SGVsbG8sIFdvcmxkIQxx-_');
  const expected = 'SGVsbG8sIFdvcmxkIQxx+/==';
  assert.strictEqual(actual, expected);
});
