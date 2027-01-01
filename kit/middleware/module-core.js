function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizePagesDir(pagesDir) {
  const withLeading = pagesDir.startsWith('/') ? pagesDir : `/${pagesDir}`;
  return withLeading.replace(/\/+$/, '');
}

export function toRoutePattern(entry, pagesDir = '/app/pages') {
  const prefix = new RegExp(`^${escapeRegExp(normalizePagesDir(pagesDir))}`);
  return entry
    .replace(prefix, '')
    .replace(/\.[^.]+$/, '')
    .replace(/\/index$/, '') || '/';
}

export function createModuleHandler(pageObj, pagesDir = '/app/pages', injectedPages = {}) {
  const pageMap = new Map();

  for (const [pattern, mod] of Object.entries(injectedPages)) {
    pageMap.set(pattern, mod);
  }

  for (const [entry, mod] of Object.entries(pageObj)) {
    pageMap.set(toRoutePattern(entry, pagesDir), mod);
  }

  return function moduleHandler(context, next) {
    context.locals.module = pageMap.get(context.routePattern);
    return next();
  };
}
