import { responseCode } from 'astro-kit/astro/endpoints';

export async function HEAD() {
  await new Promise(r => setTimeout(r, 5000));

  // Send 202 for Heartbeat to continue.
  return responseCode(200);
}
