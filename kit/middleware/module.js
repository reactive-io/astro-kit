export function toRoutePattern(entry) {
  return entry
    .replace(/^\/app\/pages/, '')
    .replace(/\.[^.]+$/, '')
    .replace(/\/index$/, '') || '/';
}

export function createModuleHandler(pageObj) {
  const pageMap = new Map();

  for (const [entry, mod] of Object.entries(pageObj)) {
    pageMap.set(toRoutePattern(entry), mod);
  }

  return function moduleHandler(context, next) {
    context.locals.module = pageMap.get(context.routePattern);
    return next();
  };
}

const pageObj = import.meta.env
  ? import.meta.glob([
      '/app/pages/**/*.{astro,js,ts,md,mdx}',
      '!/app/pages/**/_*',
      '!/app/pages/**/_*/**',
    ], { eager: true })
  : {};

export default createModuleHandler(pageObj);
