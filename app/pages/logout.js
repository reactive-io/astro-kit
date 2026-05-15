import { generateLogoutUri } from '@kit/aws/cognito';

import { ddbCookieName } from '@kit/aws/dynamodb-session';

export async function GET({ cookies, redirect, locals: { session } }) {
  await session.delete();
  cookies.delete(ddbCookieName);

  let logoutUri = generateLogoutUri();

  return redirect(logoutUri);
}
