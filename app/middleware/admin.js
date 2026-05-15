import { getActionContext } from 'astro:actions';

export default async function adminHandler(context, next) {
  if (context.isPrerendered) return next();

  const { action } = getActionContext(context);

  const is_admin_user = context.locals.user?.is_administrator;
  const is_admin_page = context.locals.module?.administered;
  const is_admin_action = (/^admin\./).test(action?.name);

  if ((is_admin_page || is_admin_action) && !is_admin_user) {
    return new Response('FORBIDDEN', { status: 403 });
  }
  return next();
}
