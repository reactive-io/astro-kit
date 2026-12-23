import {
  AWS_COGNITO_DOMAIN,
  AWS_COGNITO_CLIENT_ID,
  AWS_COGNITO_CLIENT_SECRET,
  AWS_COGNITO_USER_POOL_ID,
  AWS_COGNITO_REDIRECT_URI,
  AWS_COGNITO_LOGOUT_URI,
} from 'astro:env/server';

import crypto from 'node:crypto';

import { CognitoJwtVerifier } from 'aws-jwt-verify';

const cognitoJwtVerifier = CognitoJwtVerifier.create({
  userPoolId: AWS_COGNITO_USER_POOL_ID,
  clientId: AWS_COGNITO_CLIENT_ID,
  tokenUse: 'id',
});

export const cognitoClientId = AWS_COGNITO_CLIENT_ID;
export const cognitoRedirectPath = new URL(AWS_COGNITO_REDIRECT_URI).pathname;

const cognitoRegion = AWS_COGNITO_USER_POOL_ID.split('_')[0];

export function generateCodeVerifier() {
  const codeVerifier = crypto.randomBytes(64).toString('base64url');
  const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest().toString('base64url');

  return { codeVerifier, codeChallenge };
}

export function generateAuthorizeUrl({ state, nonce, codeChallenge }) {
  if (!state || !nonce || !codeChallenge) {
    throw new Error('Missing required authorization request parameters.');
  }

  const authParams = new URLSearchParams();
  authParams.append('response_type', 'code');
  authParams.append('client_id', AWS_COGNITO_CLIENT_ID);
  authParams.append('redirect_uri', AWS_COGNITO_REDIRECT_URI);
  authParams.append('state', state);
  authParams.append('nonce', nonce);
  authParams.append('code_challenge', codeChallenge);
  authParams.append('code_challenge_method', 'S256');

  return `https://${AWS_COGNITO_DOMAIN}/oauth2/authorize?${authParams}`;
}

export function generateLogoutUrl() {
  const logoutParams = new URLSearchParams();
  logoutParams.append('client_id', AWS_COGNITO_CLIENT_ID);
  logoutParams.append('logout_uri', AWS_COGNITO_LOGOUT_URI);

  return `https://${AWS_COGNITO_DOMAIN}/logout?${logoutParams}`;
}

export async function verifyIdToken(idToken) {
  return await cognitoJwtVerifier.verify(idToken);
}

export async function verifyAuthorizationCode({ code, codeVerifier }) {
  if (!code || !codeVerifier) {
    throw new Error('Missing required authorization code or PKCE verifier.');
  }

  const headers = new Headers();
  headers.append('Authorization', `Basic ${btoa(`${AWS_COGNITO_CLIENT_ID}:${AWS_COGNITO_CLIENT_SECRET}`)}`);
  headers.append('Content-Type', 'application/x-www-form-urlencoded');

  const body = new URLSearchParams();
  body.append('grant_type', 'authorization_code');
  body.append('redirect_uri', AWS_COGNITO_REDIRECT_URI);
  body.append('code', code);
  body.append('code_verifier', codeVerifier);

  const resp = await fetch(`https://${AWS_COGNITO_DOMAIN}/oauth2/token`, {
    method: 'POST',
    headers,
    body,
  });

  if (!resp.ok) throw new Error('Invalid authentication response.');

  const { error, id_token: idToken, access_token: accessToken, refresh_token: refreshToken, expires_in: expiresIn } = await resp.json();

  if (error || !idToken) throw new Error('Invalid authentication response.');

  const claims = await verifyIdToken(idToken);

  return { claims, idToken, accessToken, refreshToken, expiresIn };
}

export async function updateUserAttributes({ accessToken, attributes }) {
  if (!accessToken) {
    throw new Error('Access token is required to update user attributes.');
  }

  const toDelete = [];
  const toUpdate = [];

  for (const [Name, rawValue] of Object.entries(attributes || {})) {
    const value = typeof rawValue === 'string' ? rawValue.trim() : rawValue;
    if (value === undefined || value === null || value === '') {
      toDelete.push(Name);
    }
    else {
      toUpdate.push({ Name, Value: String(value) });
    }
  }

  async function send(target, body) {
    const resp = await fetch(`https://cognito-idp.${cognitoRegion}.amazonaws.com/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-amz-json-1.1',
        'X-Amz-Target': `AWSCognitoIdentityProviderService.${target}`,
      },
      body: JSON.stringify(body),
    });

    const data = await resp.json().catch(() => ({}));

    if (!resp.ok) {
      throw new Error(data.message || data.Message || 'Cognito request failed.');
    }

    return data;
  }

  if (toDelete.length > 0) {
    await send('DeleteUserAttributes', {
      AccessToken: accessToken,
      UserAttributeNames: toDelete,
    });
  }

  return toUpdate.length > 0
    ? await send('UpdateUserAttributes', {
        AccessToken: accessToken,
        UserAttributes: toUpdate,
      })
    : {};
}
