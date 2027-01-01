import { deleteSession } from '../astro/session.js';
import { responseJSON } from '../astro/endpoints.js';

export async function POST(context) {
  const { logoutUrl } = await deleteSession(context);
  return responseJSON({ logoutUrl });
}
