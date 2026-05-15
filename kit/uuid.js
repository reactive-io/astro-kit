// Generates random Base62 UUID for URL safety.
export default function base(size = 16) {
  // Each byte is 8 bits, each Base64 character is 6 bits.
  // So we need (size * 6 / 8) to convert character size to byte size.
  // We round up to ensure we have enough bytes and then slice to size.
  // We also replace '+' and '/' with '0' and '1' to make it URL safe and remove '=' padding.
  const group = Math.ceil((size * 6 / 8));
  const array = new Uint8Array(group);
  const bytes = crypto.getRandomValues(array);

  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '0')
    .replace(/\//g, '1')
    .replace(/=/g, '')
    .slice(0, size);
}

export function id() {
  return base(16);
}

export function tiny() {
  return base(8);
}

export function long() {
  return base(32);
}

export function mega() {
  return base(64);
}

export function v4() {
  return crypto.randomUUID();
}
