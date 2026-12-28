import test from 'node:test';
import assert from 'node:assert';

import { uuid, token, safeEqual, sha256, sha256Hex, sha256B64, sha256B64url } from './crypto.js';

test('sha256', () => {
  const actual = sha256('hello');
  const expected = [44, 242, 77, 186, 95, 176, 163, 14, 38, 232, 59, 42, 197, 185, 226, 158, 27, 22, 30, 92, 31, 167, 66, 94, 115, 4, 51, 98, 147, 139, 152, 36];
  assert.deepStrictEqual(actual, expected);
});

test('sha256Hex', () => {
  const actual = sha256Hex('hello');
  const expected = '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824';
  assert.strictEqual(actual, expected);
});

test('sha256B64', () => {
  const actual = sha256B64('hello');
  const expected = 'LPJNul+wow4m6DsqxbninhsWHlwfp0JecwQzYpOLmCQ=';
  assert.strictEqual(actual, expected);
});

test('sha256B64url', () => {
  const actual = sha256B64url('hello');
  const expected = 'LPJNul-wow4m6DsqxbninhsWHlwfp0JecwQzYpOLmCQ';
  assert.strictEqual(actual, expected);
});

test('sha256 rejects non-string inputs', () => {
  for (const invalid of [null, undefined, 123, {}]) {
    assert.throws(() => sha256(invalid), TypeError);
    assert.throws(() => sha256Hex(invalid), TypeError);
    assert.throws(() => sha256B64(invalid), TypeError);
    assert.throws(() => sha256B64url(invalid), TypeError);
  }
});

test('uuid', () => {
  const first = uuid();
  const second = uuid();
  assert.match(first, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  assert.notStrictEqual(first, second);
});

test('token', () => {
  const first = token();
  const second = token();
  assert.match(first, /^[A-Za-z0-9_-]{43}$/);
  assert.notStrictEqual(first, second);
  assert.match(token(64), /^[A-Za-z0-9_-]{86}$/);
  for (const invalid of [0, -1, 1.5, '32', null, NaN]) {
    assert.throws(() => token(invalid), RangeError);
  }
});

test('safeEqual', () => {
  assert.strictEqual(safeEqual('abc', 'abc'), true);
  assert.strictEqual(safeEqual('', ''), true);
  assert.strictEqual(safeEqual('abc', 'abd'), false);
  assert.strictEqual(safeEqual('abc', 'abcd'), false);
  assert.strictEqual(safeEqual('é', 'e'), false);
  assert.strictEqual(safeEqual('abc', null), false);
  assert.strictEqual(safeEqual(undefined, 'abc'), false);
  assert.strictEqual(safeEqual(123, 123), false);
});
