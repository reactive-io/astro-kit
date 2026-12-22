export default async function themeHandler(context, next) {
  const theme = context.cookies.get('bs-theme')?.value;
  context.locals.theme = theme === 'dark' ? 'dark' : 'light';
  return next();
}
