import {
  cognitoClientId,
  cognitoRedirectPath,
  generateCodeVerifier,
  generateAuthorizeUrl,
  generateLogoutUrl,
  verifyAuthorizationCode,
  verifyIdToken,
  updateUserAttributes,
} from '../aws/cognito';

import pkg from '../../package.json' with { type: 'json' };
import { uuid, safeEqual } from '../crypto';
import { toSecureProps, fromSecureProps } from './secureProps';

const STATE_COOKIE_NAME = `cognito-state-${cognitoClientId}`;
const SESSION_COOKIE_NAME = `${pkg.name}-session`;

function cookieOptions({ path = '/', maxAge } = {}) {
  return {
    sameSite: 'lax',
    httpOnly: true,
    secure: true,
    path,
    maxAge,
  };
}

export async function generateAuthorization({ cookies }, { expiresIn = (60 * 5) } = {}) {
  const { codeVerifier, codeChallenge } = generateCodeVerifier();
  const state = uuid();
  const nonce = uuid();
  const exp = Date.now() + expiresIn * 1000;

  const stateCookie = await toSecureProps({ state, nonce, codeVerifier, exp });
  cookies.set(STATE_COOKIE_NAME, stateCookie, cookieOptions({ path: cognitoRedirectPath, maxAge: expiresIn }));

  const authorizeUrl = generateAuthorizeUrl({ state, nonce, codeChallenge });

  return { authorizeUrl, expiresIn };
}

export function hasSession({ cookies }) {
  return Boolean(cookies.get(SESSION_COOKIE_NAME)?.value);
}

export async function getSession({ session }) {
  const cognito = await session.get('cognito');
  if (!cognito?.idToken) return null;

  try {
    const claims = await verifyIdToken(cognito.idToken);
    return { ...cognito, claims };
  }
  catch {
    session.destroy();
    return null;
  }
}

export async function authorizeSession({ url, cookies, session }) {
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const stateCookie = cookies.get(STATE_COOKIE_NAME)?.value;

  cookies.delete(STATE_COOKIE_NAME, { path: cognitoRedirectPath });

  if (!code || !state) throw new Error('Missing required authorization parameters.');
  if (!stateCookie) throw new Error('Login page has expired, please try again.');

  let statePayload;
  try {
    statePayload = await fromSecureProps(stateCookie);
  }
  catch {
    throw new Error('Login page has expired, please try again.');
  }

  const { state: expectedState, nonce: expectedNonce, codeVerifier, exp } = statePayload;

  if (!exp || Date.now() > exp) throw new Error('Login page has expired, please try again.');
  if (!expectedState || !safeEqual(state, expectedState)) throw new Error('Login page has expired, please try again.');
  if (!expectedNonce || !codeVerifier) throw new Error('Login page has expired, please try again.');

  const { claims, idToken, accessToken, expiresIn } = await verifyAuthorizationCode({ code, codeVerifier });

  if (!claims.nonce || !safeEqual(claims.nonce, expectedNonce)) {
    throw new Error('Invalid authentication response.');
  }
  if (!claims.email) throw new Error('Identity token is missing the email claim.');

  const csrfToken = uuid();

  session.destroy();
  session.set('cognito', { idToken, accessToken }, { ttl: expiresIn });
  session.set('astro.config', { csrfToken }, { ttl: expiresIn });

  return { claims, idToken, accessToken };
}

export async function deleteSession({ session }) {
  session.destroy();

  const logoutUrl = generateLogoutUrl();

  return { logoutUrl };
}

export async function updateSessionUserAttributes({ session }, attributes) {
  const cognito = await session.get('cognito');
  if (!cognito?.accessToken) {
    throw new Error('An active session is required to update user attributes.');
  }

  return await updateUserAttributes({ accessToken: cognito.accessToken, attributes });
}
