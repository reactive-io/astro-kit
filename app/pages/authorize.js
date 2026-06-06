export const authenticated = false;

import { verifyAuthorizationCode, generateSessionCookieOptions } from '@kit/aws/cognito';

import { fromSecureProps } from '@kit/astro/secureProps';

import { ddbCookieName, createSession } from '@kit/aws/dynamodb-session';
import { long as token } from '@kit/uuid';

export async function GET({ url, cookies, redirect }) {
  // Get authorizer code from url param
  // https://docs.aws.amazon.com/cognito/latest/developerguide/authorization-endpoint.html
  const code = url.searchParams.get('code');

  // Get PKCE code verifier value from encrypted state url param
  // https://docs.aws.amazon.com/cognito/latest/developerguide/using-pkce-in-authorization-code.html
  const state = url.searchParams.get('state');

  try {
    cookies.delete(ddbCookieName);

    if (!code || !state) throw new Error('Missing required authorization parameters.');

    const { codeVerifier } = await fromSecureProps(state);
    const { claims, accessToken } = await verifyAuthorizationCode({ code, codeVerifier });

    if (!claims.email) throw new Error('Identity token is missing the email claim.');

    const userID = claims.email.split('@')[0];

    const sessionID = token();
    const csrfToken = token();
    const expiresAt = claims.exp; // Get expiration time for server session
    const expiresIn = claims.exp - claims.iat; // Calculate Max-Age for session cookie

    const sessionCookieOptions = generateSessionCookieOptions({ maxAge: expiresIn });

    // Choose to store only the necessary fields in the session
    // This will keep the session below 4KB for lower DynamoDB costs
    // Storing claims (Cognito identity), accessToken (Cognito API calls), and expiresAt (DynamoDB TTL)
    // Skipping idToken (as we have claims) and refreshToken (we don't use it)
    await createSession(sessionID, userID, { claims, csrfToken, accessToken, expiresAt });

    cookies.set(ddbCookieName, sessionID, sessionCookieOptions);

    return redirect('/');
  }
  catch (error) {
    const params = new URLSearchParams();
    params.append('title', 'Authentication Error');
    params.append('message', error.message);

    return redirect(`/message?${params}`);
  }
}
