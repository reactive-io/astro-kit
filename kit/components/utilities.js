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

const PROD_ASTRO_SCRIPT_RE = /^\/_astro\/[A-Za-z0-9._-]+\.js$/;
const DEV_ASTRO_SCRIPT_RE = /^\/(kit|app)\/[A-Za-z0-9._/-]+\.astro\?astro&type=script&index=\d+&lang\.(js|ts)$/;

export function isAllowedPartialScriptSrc(src, isDev = import.meta.env?.DEV ?? false) {
  if (typeof src !== 'string' || src.includes('..')) return false;
  if (PROD_ASTRO_SCRIPT_RE.test(src)) return true;
  return Boolean(isDev) && DEV_ASTRO_SCRIPT_RE.test(src);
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
