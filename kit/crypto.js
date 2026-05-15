import { encode } from './b64url.js';

export async function sha256(text) {
  // Converts the text into a Uint8Array Buffer.
  const textBuffer = new TextEncoder().encode(text);
  // Hash the Uint8Array Buffer using SHA-256 into a new 256-bit Uint8Array Buffer.
  const hashBuffer = await crypto.subtle.digest('SHA-256', textBuffer);
  // Convert the 256-bit Uint8Array Buffer into an Array of 32 Bytes.
  return Array.from(new Uint8Array(hashBuffer));
}

export async function sha256Hex(text) {
  const hashBytes = await sha256(text);
  // Convert each Byte into a hexidecimal value and build them into a 64 character String.
  return hashBytes.reduce((m, b) => m + b.toString(16).padStart(2, '0'), '');
}

export async function sha256B64(text) {
  const hashBytes = await sha256(text);
  // Convert all Bytes into a Base64 String.
  return btoa(String.fromCharCode(...hashBytes));
}

export async function sha256B64url(text) {
  const hashB64 = await sha256B64(text);
  // Convert the Base64 String into a Base64url String.
  return encode(hashB64);
}

import test from 'node:test';
import assert from 'node:assert';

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
