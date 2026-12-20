export default async function themeHandler(context, next) {
  context.locals.theme = context.cookies.get('bs-theme')?.value || 'light';
  return next();
}
