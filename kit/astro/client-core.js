const DATA_IMAGE_RE = /^data:image\/(png|jpe?g|gif|webp|avif|bmp|x-icon);/i;

function stripControlChars(value) {
  let out = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code > 0x1F && code !== 0x7F) out += value[i];
  }
  return out;
}

export function isSafeUrl(url, {
  origin = globalThis.location?.origin,
  allowExternal = false,
  allowMailto = false,
  allowDataImage = false,
} = {}) {
  if (typeof url !== 'string') return false;
  const cleaned = stripControlChars(url).trim();
  if (!cleaned) return false;

  if (cleaned.startsWith('#') || cleaned.startsWith('?')) return true;

  if (cleaned.startsWith('/')) {
    return !/^\/(\/|\\|%5c)/i.test(cleaned);
  }

  // Relative path with no scheme (no ':' before the first '/', '?', or '#').
  if (/^[^:/?#]+([/?#]|$)/.test(cleaned)) return true;

  if (allowDataImage && DATA_IMAGE_RE.test(cleaned)) return true;

  let parsed;
  try {
    parsed = new URL(cleaned);
  }
  catch {
    return false;
  }

  if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
    return allowExternal || (Boolean(origin) && parsed.origin === origin);
  }
  if (allowMailto && (parsed.protocol === 'mailto:' || parsed.protocol === 'tel:')) return true;
  return false;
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
    return callbackRegistry.get(route)?.get(name) ?? callbackRegistry.get('*')?.get(name);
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

const SAFE_HTTP_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function isPlainObject(value) {
  if (typeof value !== 'object' || value === null) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function request(url, { method = 'GET', body, headers, ...init } = {}) {
  if (!isSafeUrl(url)) {
    throw new Error(`Blocked unsafe request URL: ${url}`);
  }

  const normalizedMethod = String(method).toUpperCase();
  const requestHeaders = new Headers(headers);

  if (!SAFE_HTTP_METHODS.has(normalizedMethod) && !requestHeaders.has('x-astro-csrf-token')) {
    const { csrfToken } = getAstroConfig();
    if (csrfToken) requestHeaders.set('x-astro-csrf-token', csrfToken);
  }

  let requestBody = body;
  if (isPlainObject(body)) {
    if (!requestHeaders.has('content-type')) {
      requestHeaders.set('content-type', 'application/json');
    }
    requestBody = JSON.stringify(body);
  }

  return fetch(url, {
    ...init,
    method: normalizedMethod,
    headers: requestHeaders,
    ...(requestBody !== undefined ? { body: requestBody } : {}),
  });
}
