import test from 'node:test';
import assert from 'node:assert';

import { sha256, sha256Hex, sha256B64, sha256B64url } from './crypto.js';

test('sha256', async () => {
  const actual = await sha256('hello');
  const expected = [44, 242, 77, 186, 95, 176, 163, 14, 38, 232, 59, 42, 197, 185, 226, 158, 27, 22, 30, 92, 31, 167, 66, 94, 115, 4, 51, 98, 147, 139, 152, 36];
  assert.deepStrictEqual(actual, expected);
});

test('sha256Hex', async () => {
  const actual = await sha256Hex('hello');
  const expected = '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824';
  assert.strictEqual(actual, expected);
});

test('sha256B64', async () => {
  const actual = await sha256B64('hello');
  const expected = 'LPJNul+wow4m6DsqxbninhsWHlwfp0JecwQzYpOLmCQ=';
  assert.strictEqual(actual, expected);
});

test('sha256B64url', async () => {
  const actual = await sha256B64url('hello');
  const expected = 'LPJNul-wow4m6DsqxbninhsWHlwfp0JecwQzYpOLmCQ';
  assert.strictEqual(actual, expected);
});
