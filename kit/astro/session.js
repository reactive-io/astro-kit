import {
  getSessionCookie,
  generateAuthorizeUrl,
  verifyAuthorizeCallback,
  verifyIdToken,
  setSessionCookie,
  generateLogoutUrl,
} from '../aws/cognito';

import {
  getSession as ddbGetSession,
  createSession as ddbCreateSession,
} from '../aws/dynamodb-session';

import { long as token } from '../uuid';

export { generateAuthorizeUrl };

export function hasSession(context) {
  return Boolean(getSessionCookie(context));
}

export async function getSession(context) {
  const sessionID = getSessionCookie(context);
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

export async function generateSession(context) {
  const { claims, idToken, accessToken, expiresIn } = await verifyAuthorizeCallback(context);

  if (!claims.email) throw new Error('Identity token is missing the email claim.');

  const sessionID = token();
  const csrfToken = token();
  const expiresAt = claims.exp;

  // Store only the necessary fields to keep the session below 4KB for lower DynamoDB costs.
  // Storing idToken (decoded into claims on read) and skipping refreshToken (we don't use it).
  await ddbCreateSession(sessionID, { idToken, csrfToken, accessToken, expiresAt });

  setSessionCookie(context, sessionID, { maxAge: expiresIn });

  return { sessionID, claims, idToken, csrfToken, accessToken, expiresAt };
}

export async function deleteSession(context) {
  const { locals: { session } } = context;

  if (session) {
    await session.delete();
  }

  const logoutUrl = generateLogoutUrl(context);

  return { logoutUrl };
}
