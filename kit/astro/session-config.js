/* global __ASTRO_KIT_APP_NAME__, __ASTRO_KIT_SESSION_COOKIE_NAME__ */

export const APP_NAME_SLUG = typeof __ASTRO_KIT_APP_NAME__ !== 'undefined'
  ? __ASTRO_KIT_APP_NAME__
  : 'astro-kit';

export const SESSION_COOKIE_NAME = typeof __ASTRO_KIT_SESSION_COOKIE_NAME__ !== 'undefined'
  ? __ASTRO_KIT_SESSION_COOKIE_NAME__
  : `${APP_NAME_SLUG}-session`;

export const SESSION_DEFAULT_TTL = 60 * 60 * 12; // 12 hours

const BASE_COOKIE_OPTIONS = {
  sameSite: 'lax',
  secure: true,
};

export function cookieOptions({ path = '/', maxAge } = {}) {
  return {
    ...BASE_COOKIE_OPTIONS,
    httpOnly: true,
    path,
    maxAge,
  };
}

export function sessionConfig({ ttl = SESSION_DEFAULT_TTL, cookieName = SESSION_COOKIE_NAME } = {}) {
  return {
    driver: {
      entrypoint: new URL('../aws/dynamodb-session-driver.js', import.meta.url),
      config: { ttl },
    },
    cookie: {
      ...BASE_COOKIE_OPTIONS,
      name: cookieName,
      maxAge: ttl,
    },
  };
}
