import {
  AWS_COGNITO_DOMAIN,
  AWS_COGNITO_CLIENT_ID,
  AWS_COGNITO_CLIENT_SECRET,
  AWS_COGNITO_USER_POOL_ID,
  AWS_COGNITO_REDIRECT_URI,
  AWS_COGNITO_LOGOUT_URI } from 'astro:env/server';

import crypto from 'crypto';

import { CognitoJwtVerifier } from 'aws-jwt-verify';

import { toSecureProps, fromSecureProps } from '../astro/secureProps';
import { long as token } from '../uuid';

const cognitoJwtVerifier = CognitoJwtVerifier.create({
  userPoolId: AWS_COGNITO_USER_POOL_ID,
  clientId: AWS_COGNITO_CLIENT_ID,
  tokenUse: 'id',
});

const cognitoStateCookieName = `cognito-state-${AWS_COGNITO_CLIENT_ID}`;
const stateCookiePath = new URL(AWS_COGNITO_REDIRECT_URI).pathname;

const cognitoSessionCookieName = `cognito-session-${AWS_COGNITO_CLIENT_ID}`;

export async function generateAuthorizeUrl({ cookies }, { expiresIn = 60 * 5 } = {}) {
  const { codeVerifier, codeChallenge } = generateCodeVerifier();
  const state = token();
  const exp = Date.now() + expiresIn * 1000;

  const stateCookie = await toSecureProps({ state, codeVerifier, exp });
  cookies.set(cognitoStateCookieName, stateCookie, generateStateCookieOptions({ maxAge: expiresIn }));

  const authParams = new URLSearchParams();
  authParams.append('response_type', 'code');
  authParams.append('client_id', AWS_COGNITO_CLIENT_ID);
  authParams.append('redirect_uri', AWS_COGNITO_REDIRECT_URI);
  authParams.append('state', state);
  authParams.append('code_challenge', codeChallenge);
  authParams.append('code_challenge_method', 'S256');

  return `https://${AWS_COGNITO_DOMAIN}/oauth2/authorize?${authParams}`;
}

export async function verifyAuthorizeCallback({ url, cookies }) {
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const stateCookie = cookies.get(cognitoStateCookieName)?.value;

  cookies.delete(cognitoStateCookieName, { path: stateCookiePath });
  cookies.delete(cognitoSessionCookieName, { path: '/' });

  if (!code || !state) throw new Error('Missing required authorization parameters.');
  if (!stateCookie) throw new Error('Login page has expired, please try again.');

  const { state: expectedState, codeVerifier, exp } = await fromSecureProps(stateCookie);

  if (!exp || Date.now() > exp) throw new Error('Login page has expired, please try again.');
  if (!expectedState || !verifyState(state, expectedState)) throw new Error('Login page has expired, please try again.');

  return await verifyAuthorizationCode({ code, codeVerifier });
}

export function getSessionCookie({ cookies }) {
  return cookies.get(cognitoSessionCookieName)?.value;
}

export function setSessionCookie({ cookies }, sessionID, { path = '/', maxAge = (60 * 60 * 12) } = {}) {
  cookies.set(cognitoSessionCookieName, sessionID, generateSessionCookieOptions({ path, maxAge }));
}

export async function verifyIdToken(idToken) {
  return await cognitoJwtVerifier.verify(idToken);
}

export function generateLogoutUrl({ cookies }) {
  cookies.delete(cognitoSessionCookieName, { path: '/' });

  const logoutParams = new URLSearchParams();
  logoutParams.append('client_id', AWS_COGNITO_CLIENT_ID);
  logoutParams.append('logout_uri', AWS_COGNITO_LOGOUT_URI);

  return `https://${AWS_COGNITO_DOMAIN}/logout?${logoutParams}`;
}

function generateCodeVerifier() {
  const codeVerifier = crypto.randomBytes(64).toString('base64url');
  const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest().toString('base64url');

  return { codeVerifier, codeChallenge };
}

function generateSessionCookieOptions({ path = '/', maxAge = (60 * 60 * 12) } = {}) {
  return {
    sameSite: 'lax',
    httpOnly: true,
    secure: true,
    path, // Default: '/'
    maxAge, // Default: 12 hours
  };
}

function generateStateCookieOptions({ path = stateCookiePath, maxAge = (60 * 5) } = {}) {
  return generateSessionCookieOptions({ path, maxAge });
}

function verifyState(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

async function verifyAuthorizationCode({ code, codeVerifier }) {
  if (!code) throw new Error('No authentication code provided');

  const method = 'POST';

  const headers = new Headers();
  headers.append('Authorization', `Basic ${btoa(`${AWS_COGNITO_CLIENT_ID}:${AWS_COGNITO_CLIENT_SECRET}`)}`);
  headers.append('Content-Type', 'application/x-www-form-urlencoded');

  const body = new URLSearchParams();
  body.append('grant_type', 'authorization_code');
  body.append('redirect_uri', AWS_COGNITO_REDIRECT_URI);
  body.append('code', code);

  if (codeVerifier) {
    body.append('code_verifier', codeVerifier);
  }

  const request = { method, headers, body };

  const resp = await fetch(`https://${AWS_COGNITO_DOMAIN}/oauth2/token`, request);
  const { error, id_token: idToken, access_token: accessToken, refresh_token: refreshToken, expires_in: expiresIn } = await resp.json();

  if (error) throw new Error('Invalid authentication response.');

  const claims = await verifyIdToken(idToken);

  return { claims, idToken, accessToken, refreshToken, expiresIn };
}
