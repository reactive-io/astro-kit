import pkg from '../../package.json' with { type: 'json' };

export const SESSION_COOKIE_NAME = `${pkg.name}-session`;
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
    ttl,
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
