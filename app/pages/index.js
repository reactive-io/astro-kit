export const authenticated = false;

import { ddbCookieName } from '@kit/aws/dynamodb-session';

export async function GET({ cookies, redirect }) {
  if (cookies.get(ddbCookieName)) {
    return redirect('/home');
  }
  else {
    return redirect('/login');
  }
}
