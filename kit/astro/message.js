import { APP_NAME_SLUG } from './session-config.js';
import { toSecureProps, fromSecureProps } from './secureProps.js';

const MESSAGE_PATH = '/message';
const MESSAGE_AAD = `url:${MESSAGE_PATH}:${APP_NAME_SLUG}`;
const MESSAGE_TTL = 60 * 5; // 5 minutes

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

export async function toMessageUrl({ title, body, link, expiresIn = MESSAGE_TTL } = {}) {
  const payload = {
    ...normalizeMessage({ title, body, link }),
    exp: Date.now() + expiresIn * 1000,
  };

  const params = new URLSearchParams();
  params.set('_p', await toSecureProps(payload, MESSAGE_AAD));
  return `${MESSAGE_PATH}?${params}`;
}

export async function redirectMessage(context, options) {
  return context.redirect(await toMessageUrl(options));
}

export async function getMessage({ url }) {
  const query = url.searchParams.get('_p');
  if (!query) return normalizeMessage();

  try {
    const payload = await fromSecureProps(query, `url:${url.pathname}:${APP_NAME_SLUG}`);
    if (!payload?.exp || Date.now() > payload.exp) {
      return normalizeMessage();
    }

    return normalizeMessage(payload);
  }
  catch {
    return normalizeMessage();
  }
}
