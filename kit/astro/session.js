import crypto from 'node:crypto';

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

import {
  getSession as ddbGetSession,
  createSession as ddbCreateSession,
} from '../aws/dynamodb-session';

import { toSecureProps, fromSecureProps } from './secureProps';
import { long as token } from '../uuid';

const DEFAULT_AUTHORIZE_EXPIRES_IN = 60 * 5;
const STATE_COOKIE_NAME = `cognito-state-${cognitoClientId}`;
const SESSION_COOKIE_NAME = `cognito-session-${cognitoClientId}`;

function cookieOptions({ path = '/', maxAge } = {}) {
  return {
    sameSite: 'lax',
    httpOnly: true,
    secure: true,
    path,
    maxAge,
  };
}

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

export async function generateAuthorization({ cookies }, { expiresIn = DEFAULT_AUTHORIZE_EXPIRES_IN } = {}) {
  const { codeVerifier, codeChallenge } = generateCodeVerifier();
  const state = token();
  const nonce = token();
  const exp = Date.now() + expiresIn * 1000;

  const stateCookie = await toSecureProps({ state, nonce, codeVerifier, exp });
  cookies.set(STATE_COOKIE_NAME, stateCookie, cookieOptions({ path: cognitoRedirectPath, maxAge: expiresIn }));

  const authorizeUrl = generateAuthorizeUrl({ state, nonce, codeChallenge });

  return { authorizeUrl, expiresIn };
}

export function hasSession({ cookies }) {
  return Boolean(cookies.get(SESSION_COOKIE_NAME)?.value);
}

export async function getSession({ cookies }) {
  const sessionID = cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionID) return null;

  const session = await ddbGetSession(sessionID);
  if (!session.idToken) return null;
  if (session.expiresAt && session.expiresAt <= Math.floor(Date.now() / 1000)) return null;

  try {
    const claims = await verifyIdToken(session.idToken);
    return { ...session, claims };
  }
  catch {
    return null;
  }
}

export async function authorizeSession({ url, cookies }) {
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const stateCookie = cookies.get(STATE_COOKIE_NAME)?.value;

  cookies.delete(STATE_COOKIE_NAME, { path: cognitoRedirectPath });
  cookies.delete(SESSION_COOKIE_NAME, { path: '/' });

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

  const sessionID = token();
  const csrfToken = token();
  const expiresAt = claims.exp;

  // Store only the necessary fields to keep the session below 4KB for lower DynamoDB costs.
  // Storing idToken (decoded into claims on read) and skipping refreshToken (we don't use it).
  await ddbCreateSession(sessionID, { csrfToken, idToken, accessToken, expiresAt });

  cookies.set(SESSION_COOKIE_NAME, sessionID, cookieOptions({ maxAge: expiresIn }));

  return { sessionID, claims, idToken, accessToken, expiresAt };
}

export async function deleteSession({ cookies, locals: { session } }) {
  try {
    if (session) {
      await session.delete();
    }
  }
  finally {
    cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
  }

  const logoutUrl = generateLogoutUrl();

  return { logoutUrl };
}

export async function updateSessionUserAttributes({ locals: { session } }, attributes) {
  if (!session?.accessToken) {
    throw new Error('An active session is required to update user attributes.');
  }

  return await updateUserAttributes({ accessToken: session.accessToken, attributes });
}
