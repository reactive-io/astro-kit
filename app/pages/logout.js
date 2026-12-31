import { deleteSession } from '@kit/astro/session';
import { verifyCsrf, responseJSON, responseCode } from '@kit/astro/endpoints';

export async function POST(context) {
  if (!await verifyCsrf(context)) return responseCode(403);

  const { logoutUrl } = await deleteSession(context);
  return responseJSON({ logoutUrl });
}
