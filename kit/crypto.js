import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';

export function uuid() {
  return randomUUID();
}

export function token(bytes = 32) {
  if (!Number.isInteger(bytes) || bytes < 1) {
    throw new RangeError('Expected a positive integer number of bytes.');
  }
  return randomBytes(bytes).toString('base64url');
}

export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const hashA = createHash('sha256').update(a, 'utf8').digest();
  const hashB = createHash('sha256').update(b, 'utf8').digest();
  return timingSafeEqual(hashA, hashB);
}

function hash(text) {
  if (typeof text !== 'string') throw new TypeError('Expected a string to hash.');
  return createHash('sha256').update(text, 'utf8');
}

export function sha256(text) {
  return Array.from(hash(text).digest());
}

export function sha256Hex(text) {
  return hash(text).digest('hex');
}

export function sha256B64(text) {
  return hash(text).digest('base64');
}

export function sha256B64url(text) {
  return hash(text).digest('base64url');
}
