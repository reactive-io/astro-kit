import {
  AWS_COGNITO_DOMAIN,
  AWS_COGNITO_CLIENT_ID,
  AWS_COGNITO_CLIENT_SECRET,
  AWS_COGNITO_USER_POOL_ID,
  AWS_COGNITO_REDIRECT_URI,
  AWS_COGNITO_LOGOUT_URI } from 'astro:env/server';

import { CognitoJwtVerifier } from 'aws-jwt-verify';

import crypto from 'crypto';

export function generateAuthorizeUri({ state, codeChallenge }) {
  const authParams = new URLSearchParams();
  authParams.append('response_type', 'code');
  authParams.append('client_id', AWS_COGNITO_CLIENT_ID);
  authParams.append('redirect_uri', AWS_COGNITO_REDIRECT_URI);

  if (state) {
    authParams.append('state', state);
  }
  if (codeChallenge) {
    authParams.append('code_challenge', codeChallenge);
    authParams.append('code_challenge_method', 'S256');
  }

  return `https://${AWS_COGNITO_DOMAIN}/oauth2/authorize?${authParams}`;
}

export function generateLogoutUri() {
  const logoutParams = new URLSearchParams();
  logoutParams.append('client_id', AWS_COGNITO_CLIENT_ID);
  logoutParams.append('logout_uri', AWS_COGNITO_LOGOUT_URI);

  return `https://${AWS_COGNITO_DOMAIN}/logout?${logoutParams}`;
}

export async function generateCodeVerifier() {
  const codeVerifier = crypto.randomBytes(64).toString('base64url');
  const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest().toString('base64url');

  return { codeVerifier, codeChallenge };
}

export function generateSessionCookieOptions({ path = '/', maxAge = (60 * 60 * 12) } = {}) {
  return {
    sameSite: 'lax',
    httpOnly: true,
    secure: true,
    path, // Default: '/'
    maxAge, // Default: 12 hours
  };
}

export async function verifyAuthorizationCode({ code, codeVerifier }) {
  if (!code) throw new Error('No authentication code provided');

  const cognitoJwtVerifier = CognitoJwtVerifier.create({
    userPoolId: AWS_COGNITO_USER_POOL_ID,
    clientId: AWS_COGNITO_CLIENT_ID,
    tokenUse: 'id',
  });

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

  const claims = await cognitoJwtVerifier.verify(idToken);

  return { claims, idToken, accessToken, refreshToken, expiresIn };
}
