const pageObj = import.meta.glob('../pages/**/[^_]*.(astro|js|ts|md|mdx)', { eager: true });
const pageMap = new Map();

for (const [entry, mod] of Object.entries(pageObj)) {
  let route;
  route = entry.substr(8);
  route = route.substr(0, route.lastIndexOf('.'));
  route = route.replace('/index', '');
  route = route || '/';
  pageMap.set(route, mod);
}

export default function moduleHandler(context, next) {
  context.locals.module = pageMap.get(context.routePattern);
  return next();
}
