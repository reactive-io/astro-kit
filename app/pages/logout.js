import { deleteSession } from '@kit/astro/session';
import { responseJSON } from '@kit/astro/endpoints';

export async function POST(context) {
  const { logoutUrl } = await deleteSession(context);
  return responseJSON({ logoutUrl });
}
