import { deleteSession } from '@kit/astro/session';

export async function GET(context) {
  const { logoutUrl } = await deleteSession(context);

  return context.redirect(logoutUrl);
}
