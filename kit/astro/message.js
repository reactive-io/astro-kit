import pkg from '../../package.json' with { type: 'json' };

import { cookieOptions } from './session-config.js';
import { toSecureProps, fromSecureProps } from './secureProps.js';

const MESSAGE_COOKIE_PATH = '/message';
const MESSAGE_COOKIE_NAME = `${pkg.name}-message`;
const MESSAGE_COOKIE_AAD = `cookie:${MESSAGE_COOKIE_NAME}`;
const MESSAGE_COOKIE_TTL = 60 * 10; // 10 minutes

const MESSAGE_DEFAULT = {
  title: 'No Message',
  body: 'There is no message to display.',
};

const MESSAGE_LINK_DEFAULT = {
  href: '/',
  icon: 'house-fill',
  text: 'Go Home',
};

function normalizeMessage({ title = MESSAGE_DEFAULT.title, body = MESSAGE_DEFAULT.body, link } = {}) {
  const { href = MESSAGE_LINK_DEFAULT.href, icon = MESSAGE_LINK_DEFAULT.icon, text = MESSAGE_LINK_DEFAULT.text } = link ?? {};
  return { title, body, link: { href, icon, text } };
}

export async function setMessage({ cookies }, { title, body, link, expiresIn = MESSAGE_COOKIE_TTL } = {}) {
  const payload = {
    ...normalizeMessage({ title, body, link }),
    exp: Date.now() + expiresIn * 1000,
  };

  const encrypted = await toSecureProps(payload, MESSAGE_COOKIE_AAD);
  cookies.set(MESSAGE_COOKIE_NAME, encrypted, cookieOptions({ path: MESSAGE_COOKIE_PATH, maxAge: expiresIn }));
}

export async function redirectMessage(context, options) {
  await setMessage(context, options);
  return context.redirect(MESSAGE_COOKIE_PATH);
}

export async function getMessage({ cookies }) {
  const cookie = cookies.get(MESSAGE_COOKIE_NAME)?.value;
  if (!cookie) return normalizeMessage();

  try {
    const payload = await fromSecureProps(cookie, MESSAGE_COOKIE_AAD);
    if (!payload?.exp || Date.now() > payload.exp) {
      deleteMessage({ cookies });
      return normalizeMessage();
    }

    return normalizeMessage(payload);
  }
  catch {
    deleteMessage({ cookies });
    return normalizeMessage();
  }
}

export function deleteMessage({ cookies }) {
  cookies.delete(MESSAGE_COOKIE_NAME, { path: MESSAGE_COOKIE_PATH });
}
