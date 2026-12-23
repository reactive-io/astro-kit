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
  // Convert each Byte into a hexadecimal value and build them into a 64 character String.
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
