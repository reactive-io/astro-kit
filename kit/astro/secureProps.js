import { decodeKey, encryptString, decryptString } from '@astrojs/runtime/_internal/core/encryption.js';
import { stringify, parse } from 'devalue';

import { SESSION_COOKIE_NAME } from './session-config.js';

let cachedEncodedKey;
let cachedKeyPromise;

function resolveEnvironmentKey() {
  const encodedKey = process.env.ASTRO_KEY || import.meta.env?.ASTRO_KEY || '';
  if (!encodedKey) {
    throw new Error('ASTRO_KEY environment variable is required. Run "npx astro create-key" and set ASTRO_KEY in your environment or .env file.');
  }
  if (encodedKey !== cachedEncodedKey) {
    cachedEncodedKey = encodedKey;
    cachedKeyPromise = decodeKey(encodedKey);
  }
  return cachedKeyPromise;
}

function sessionScope(context) {
  const sessionId = context?.cookies?.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionId) throw new Error('An active session is required for secureProps.');
  return sessionId;
}

export default async function secureProps(context, { required = false } = {}) {
  const query = context.url.searchParams.get('_p');

  // If a SecureProps query param is given, decrypt and verify it against this URL and session.
  // Else, fall back to Astro.props unless the caller requires an encrypted payload.
  if (query) {
    return await fromSecureProps(query, `url:${context.url.pathname}:${sessionScope(context)}`);
  }

  if (required) {
    throw new Error('Your request has failed! Reload the page and try again.');
  }

  return context.props ?? {};
}

export function toActionProps(context, actionName, props) {
  return toSecureProps(props, `action:${actionName}:${sessionScope(context)}`);
}

export function fromActionProps(context, actionName, cipherText) {
  return fromSecureProps(cipherText, `action:${actionName}:${sessionScope(context)}`);
}

export async function toSecureUrl(context, path, { props, params } = {}) {
  if (!path) return undefined;

  const url = new URL(path, context.url);

  if (props) {
    url.searchParams.set('_p', await toSecureProps(props, `url:${url.pathname}:${sessionScope(context)}`));
  }

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value);
    }
  }

  return `${url.pathname}${url.search}`;
}

export async function toSecureProps(props, additionalData) {
  const key = await resolveEnvironmentKey();
  return await encryptString(key, stringify(props), additionalData);
}

export async function fromSecureProps(cipherText, additionalData) {
  const key = await resolveEnvironmentKey();
  try {
    const plainText = await decryptString(key, cipherText, additionalData);
    return parse(plainText);
  }
  catch {
    throw new Error('Your request has failed! Reload the page and try again.');
  }
}
