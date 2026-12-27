import { getEnvironmentKey, encryptString, decryptString } from '@astrojs/runtime/_internal/core/encryption.js';
import { stringify, parse } from 'devalue';

import { SESSION_COOKIE_NAME } from './session-config';

const EnvironmentKey = await getEnvironmentKey();

function sessionScope(context) {
  return context?.cookies?.get(SESSION_COOKIE_NAME)?.value || 'anon';
}

export default async function secureProps(input, { required = false } = {}) {
  const query = input?.url.searchParams.get('_p');
  const props = input?.props;

  // If a SecureProps query param is given, decrypt and verify it against this route and session.
  // Else, fall back to Astro.props unless the caller requires an encrypted payload.
  if (query) {
    return await fromSecureProps(query, `url:${input.url.pathname}:${sessionScope(input)}`);
  }

  if (required) {
    throw new Error('Your request has failed! Reload the page and try again.');
  }

  return props;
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

export async function toSecureProps(props, context) {
  return await encryptString(EnvironmentKey, stringify(props), context);
}

export async function fromSecureProps(cipherText, context) {
  try {
    const plainText = await decryptString(EnvironmentKey, cipherText, context);
    return parse(plainText);
  }
  catch {
    throw new Error('Your request has failed! Reload the page and try again.');
  }
}
