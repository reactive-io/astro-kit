import test from 'node:test';
import assert from 'node:assert';

import { toB64url, fromB64url, encode, decode } from './b64url.js';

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
