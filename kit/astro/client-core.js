export function uuid() {
  return crypto.randomUUID();
}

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

const PROD_ASTRO_SCRIPT_RE = /^\/_astro\/[A-Za-z0-9._-]+\.js$/;
const DEV_ASTRO_SCRIPT_RE = /^\/(?:kit|app|src|node_modules\/(?:@[^/]+\/)?astro-kit|@fs\/[A-Za-z0-9._/-]+)\/[A-Za-z0-9._/-]+\.astro\?astro&type=script&index=\d+&lang\.(js|ts)$/;

export function isAllowedPartialScriptSrc(src, isDev = import.meta.env?.DEV ?? false) {
  if (typeof src !== 'string' || src.includes('..')) return false;
  if (PROD_ASTRO_SCRIPT_RE.test(src)) return true;
  return Boolean(isDev) && DEV_ASTRO_SCRIPT_RE.test(src);
}

const BLOCKED_TAGS = new Set([
  'SCRIPT',
  'IFRAME',
  'OBJECT',
  'EMBED',
  'BASE',
  'META',
  'LINK',
  'STYLE',
]);

const URL_ATTRS = new Set(['href', 'src', 'action', 'formaction', 'xlink:href']);

function scrubElementTree(root) {
  const moduleScripts = [];
  const elements = Array.from(root.querySelectorAll('*'));
  for (const el of elements) {
    if (!el.isConnected && !root.contains(el)) continue;
    if (el.tagName === 'SCRIPT') {
      const src = el.getAttribute?.('src');
      const isModule = el.getAttribute?.('type')?.toLowerCase() === 'module';
      const isEmpty = !el.textContent?.trim();
      if (isModule && isEmpty && isAllowedPartialScriptSrc(src)) {
        moduleScripts.push(src);
      }
      el.remove();
      continue;
    }
    if (BLOCKED_TAGS.has(el.tagName)) {
      el.remove();
      continue;
    }
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on') || name === 'style' || name.startsWith('shadowroot')) {
        el.removeAttribute(attr.name);
        continue;
      }
      if (URL_ATTRS.has(name)) {
        const allowMailto = name === 'href' || name === 'xlink:href';
        const allowDataImage = name === 'src';
        if (!isSafeUrl(attr.value, { allowExternal: true, allowMailto, allowDataImage })) {
          el.removeAttribute(attr.name);
        }
      }
    }
    if (el.tagName === 'TEMPLATE' && el.content) {
      scrubElementTree(el.content);
    }
  }
  return moduleScripts;
}

const PARTIAL_HTML_POSITIONS = {
  insert: (el, fragment) => el.replaceChildren(fragment),
  replace: (el, fragment) => el.replaceWith(fragment),
  before: (el, fragment) => el.before(fragment),
  prepend: (el, fragment) => el.prepend(fragment),
  append: (el, fragment) => el.append(fragment),
  after: (el, fragment) => el.after(fragment),
};

const loadedPartialScripts = new Set();

function emitPartialEvent() {
  if (typeof document !== 'undefined' && typeof document.dispatchEvent === 'function' && typeof Event === 'function') {
    document.dispatchEvent(new Event('astro-kit:partial'));
  }
}

// Values for `targetPosition`:
// 'insert': Parses and replaces child nodes of the target (default).
// 'replace': Parses and replaces the target node itself.
// 'before': Parses and inserts HTML immediately before the target.
// 'prepend': Parses and inserts HTML as the first child of the target.
// 'append': Parses and inserts HTML as the last child of the target.
// 'after': Parses and inserts HTML immediately after the target.
// 'text': Inserts escaped plain text into the target (no HTML parsing).
export function partial(text, targetElement, targetPosition = 'insert') {
  if (!targetElement) return;
  const content = text == null ? '' : String(text);

  if (targetPosition === 'text') {
    targetElement.textContent = content;
    emitPartialEvent();
    return;
  }

  const insert = PARTIAL_HTML_POSITIONS[targetPosition];
  if (!insert) {
    throw new RangeError(`Invalid partial targetPosition "${targetPosition}".`);
  }

  const template = document.createElement('template');
  template.innerHTML = content;
  const moduleScripts = scrubElementTree(template.content);
  insert(targetElement, template.content);
  emitPartialEvent();

  for (const src of moduleScripts) {
    if (loadedPartialScripts.has(src)) continue;
    const alreadyPresent = Array.from(document.scripts || []).some(
      s => s.type === 'module' && s.getAttribute?.('src') === src,
    );
    loadedPartialScripts.add(src);
    if (alreadyPresent) continue;

    const script = document.createElement('script');
    script.type = 'module';
    script.src = src;
    script.addEventListener?.('error', () => {
      loadedPartialScripts.delete(src);
      script.remove?.();
    }, { once: true });
    document.head.append(script);
  }
}

const THEME_COOKIE_NAME = 'bs-theme';
const THEME_COOKIE_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 365;
const VALID_THEME_SETTINGS = new Set(['light', 'dark', 'auto']);

export function getThemeSetting() {
  const value = document.documentElement.getAttribute('data-bs-theme');
  return (value === 'light' || value === 'dark') ? value : 'auto';
}

export function getTheme() {
  const setting = getThemeSetting();
  if (setting !== 'auto') return setting;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export async function setTheme(theme) {
  if (!VALID_THEME_SETTINGS.has(theme)) {
    throw new RangeError(`Invalid theme "${theme}". Expected "light", "dark", or "auto".`);
  }

  if (theme === 'auto') {
    document.documentElement.removeAttribute('data-bs-theme');
    if (typeof cookieStore !== 'undefined') {
      await cookieStore.delete({ name: THEME_COOKIE_NAME, path: '/' });
    }
    else {
      document.cookie = `${THEME_COOKIE_NAME}=; path=/; max-age=0; samesite=lax`;
    }
  }
  else {
    document.documentElement.setAttribute('data-bs-theme', theme);
    if (typeof cookieStore !== 'undefined') {
      await cookieStore.set({
        name: THEME_COOKIE_NAME,
        value: theme,
        path: '/',
        expires: Date.now() + THEME_COOKIE_MAX_AGE_MS,
        sameSite: 'lax',
      });
    }
    else {
      document.cookie = `${THEME_COOKIE_NAME}=${theme}; path=/; max-age=${THEME_COOKIE_MAX_AGE_MS / 1000}; samesite=lax`;
    }
  }

  return theme;
}

export function toggleTheme() {
  return setTheme(getTheme() === 'dark' ? 'light' : 'dark');
}

export async function logout(url = '/logout') {
  const response = await request(url, { method: 'POST' });

  if (response.ok) {
    const { logoutUrl } = await response.json();
    if (logoutUrl) {
      if (!isSafeUrl(logoutUrl, { allowExternal: true })) {
        throw new Error(`Blocked unsafe logout URL: ${logoutUrl}`);
      }
      window.location.assign(logoutUrl);
    }
  }

  return response;
}
