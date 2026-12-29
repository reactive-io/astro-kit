export function htmlId() {
  return crypto.randomUUID();
}

export function htmlKey(...parts) {
  return parts
    // Remove any `null` or `undefined` items from arguments.
    .filter(item => item != null).join('-')
    // Split camelCase and digit-to-uppercase boundaries (e.g. `firstName` -> `first-Name`, `s3Bucket` -> `s3-Bucket`).
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    // Split acronym-to-word boundaries (e.g. `HTMLString` -> `HTML-String`).
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    // Convert all characters to lowercase.
    .toLowerCase()
    // Replace runs of non-alphanumeric characters with a single dash.
    .replace(/[^a-z0-9]+/g, '-')
    // Remove any leading or trailing dashes.
    .replace(/^-|-$/g, '');
}

export function byteSize(bytes) {
  if (typeof bytes !== 'number' || Number.isNaN(bytes) || bytes < 0) return '0 B';

  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let value = bytes;
  let idx = 0;

  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024;
    idx += 1;
  }

  const formatted = idx === 0 ? value : Number(value.toFixed(2));
  return `${formatted} ${units[idx]}`;
}

// Values for `targetPosition`:
// 'innerHTML': Parses and inserts HTML content into the target.
// 'outerHTML': Parses and overwrites HTML content over the target.
// 'innerText': Inserts only human-readable content into the target.
// 'textContent': Inserts all content including tags into the target.
// 'beforebegin': Parses and inserts HTML above the target.
// 'afterbegin': Parses and inserts HTML as the first child of the target.
// 'beforeend': Parses and inserts HTML as the last child of the target.
// 'afterend': Parses and inserts HTML after the target.
export function partial(text, targetElement, targetPosition = 'innerHTML') {
  if (/^(innerHTML|innerText|outerHTML|textContent)$/.test(targetPosition)) {
    targetElement[targetPosition] = text;
  }
  else {
    targetElement.insertAdjacentHTML(targetPosition, text);
  }
}

export function createBuildPath(base = '', params = {}) {
  let resolvedBase = base;

  for (const [key, val = ''] of Object.entries(params)) {
    resolvedBase = resolvedBase
      .replaceAll(`[[...${key}]]`, val)
      .replaceAll(`[...${key}]`, val)
      .replaceAll(`[${key}]`, val);
  }

  return function buildPath(...segments) {
    const normalized = [resolvedBase, ...segments]
      .filter(s => s !== undefined && s !== null && s !== false && s !== '')
      // Trim leading and trailing slashes from each segment.
      .map(s => String(s).replace(/^\/+|\/+$/g, ''))
      .filter(Boolean)
      .join('/')
      // Collapse any duplicate internal slashes.
      .replace(/\/+/g, '/');

    return `/${normalized}`;
  };
}

export function isPathActive(current, target) {
  // Strip trailing slashes (preserving root '/') before comparing segments.
  const norm = p => p.replace(/\/+$/, '') || '/';
  const curr = norm(current);
  const href = norm(target);
  return curr === href || curr.startsWith(`${href}/`);
}

export function getAstroConfig() {
  const content = document.querySelector('meta[name="astro-config"]')?.content;
  return content ? JSON.parse(content) : {};
}

function getRoutePattern() {
  return document.querySelector('meta[name="astro-route"]')?.content || window.location.pathname;
}

const callbackRegistry = new Map();

export const callbacks = {
  add(name, callback, route = getRoutePattern()) {
    if (typeof callback !== 'function') {
      throw new TypeError(`Expected callback "${name}" to be a function.`);
    }
    let routeCallbacks = callbackRegistry.get(route);
    if (!routeCallbacks) {
      routeCallbacks = new Map();
      callbackRegistry.set(route, routeCallbacks);
    }
    routeCallbacks.set(name, callback);
  },
  get(name, route = getRoutePattern()) {
    return callbackRegistry.get(route)?.get(name);
  },
  use(name, args = {}, route = getRoutePattern()) {
    const callback = this.get(name, route);
    if (!callback) {
      console.warn(`Callback "${name}" not found for route "${route}".`);
      return undefined;
    }
    return callback(args);
  },
};
