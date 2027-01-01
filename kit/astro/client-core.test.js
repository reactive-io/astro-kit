import test from 'node:test';
import assert from 'node:assert';

import {
  uuid,
  isSafeUrl,
  getAstroConfig,
  callbacks,
  request,
  isAllowedPartialScriptSrc,
  partial,
  getThemeSetting,
  getTheme,
  setTheme,
  toggleTheme,
  logout,
} from './client-core.js';

test('uuid generates unique v4 UUIDs', () => {
  const first = uuid();
  const second = uuid();
  assert.match(first, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  assert.notStrictEqual(first, second);
});

test('callbacks registers, isolates by path, and invokes handlers', () => {
  const fnA = args => `A:${args.value}`;
  const fnB = args => `B:${args.value}`;

  callbacks.add('save', fnA, '/page-a');
  callbacks.add('save', fnB, '/page-b');

  assert.strictEqual(callbacks.get('save', '/page-a'), fnA);
  assert.strictEqual(callbacks.get('save', '/page-b'), fnB);
  assert.strictEqual(callbacks.get('save', '/page-c'), undefined);

  assert.strictEqual(callbacks.use('save', { value: 1 }, '/page-a'), 'A:1');
  assert.strictEqual(callbacks.use('save', { value: 2 }, '/page-b'), 'B:2');
  assert.strictEqual(callbacks.use('missing', {}, '/page-a'), undefined);
  assert.throws(() => callbacks.add('invalid', 'not-a-function', '/page-a'), TypeError);

  const fnGlobal = args => `G:${args.value}`;
  callbacks.add('shared', fnGlobal, '*');
  assert.strictEqual(callbacks.get('shared', '/page-a'), fnGlobal);
  assert.strictEqual(callbacks.get('shared', '/page-c'), fnGlobal);
  assert.strictEqual(callbacks.use('shared', { value: 3 }, '/page-c'), 'G:3');

  const fnOverride = args => `O:${args.value}`;
  callbacks.add('shared', fnOverride, '/page-a');
  assert.strictEqual(callbacks.get('shared', '/page-a'), fnOverride);
  assert.strictEqual(callbacks.get('shared', '/page-c'), fnGlobal);
  assert.strictEqual(callbacks.use('shared', { value: 4 }, '/page-a'), 'O:4');
  assert.strictEqual(callbacks.use('shared', { value: 4 }, '/page-c'), 'G:4');
});

test('isSafeUrl allows safe URLs and rejects dangerous or ambiguous schemes', () => {
  assert.strictEqual(isSafeUrl('relative/path'), true);
  assert.strictEqual(isSafeUrl('#section'), true);
  assert.strictEqual(isSafeUrl('?q=1'), true);
  assert.strictEqual(isSafeUrl('/examples/forms'), true);
  assert.strictEqual(isSafeUrl('https://example.com/a'), false);
  assert.strictEqual(isSafeUrl('http://localhost:4321/a'), false);
  assert.strictEqual(isSafeUrl('https://example.com/a', { origin: 'https://example.com' }), true);
  assert.strictEqual(isSafeUrl('https://example.com/a', { origin: 'https://app.example.com' }), false);
  assert.strictEqual(isSafeUrl('https://example.com/a', { allowExternal: true }), true);
  assert.strictEqual(isSafeUrl('http://localhost:4321/a', { allowExternal: true }), true);
  assert.strictEqual(isSafeUrl('mailto:user@example.com'), false);
  assert.strictEqual(isSafeUrl('mailto:user@example.com', { allowMailto: true }), true);
  assert.strictEqual(isSafeUrl('tel:+15551234567'), false);
  assert.strictEqual(isSafeUrl('tel:+15551234567', { allowMailto: true }), true);
  assert.strictEqual(isSafeUrl('data:image/png;base64,iVBORw0KGgo='), false);
  assert.strictEqual(isSafeUrl('data:image/png;base64,iVBORw0KGgo=', { allowDataImage: true }), true);

  assert.strictEqual(isSafeUrl(null), false);
  assert.strictEqual(isSafeUrl(''), false);
  assert.strictEqual(isSafeUrl('   '), false);
  assert.strictEqual(isSafeUrl('//evil.com'), false);
  assert.strictEqual(isSafeUrl('/\\evil.com'), false);
  assert.strictEqual(isSafeUrl('/%5cevil.com'), false);
  assert.strictEqual(isSafeUrl('javascript:alert(1)'), false);
  assert.strictEqual(isSafeUrl('j\ta\nv\raScript:alert(1)'), false);
  assert.strictEqual(isSafeUrl('vbscript:msgbox(1)'), false);
  assert.strictEqual(isSafeUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.strictEqual(isSafeUrl('data:image/svg+xml,<svg onload=alert(1)>', { allowDataImage: true }), false);
});

test('getAstroConfig reads and parses astro-config meta tag', () => {
  const originalDocument = globalThis.document;
  try {
    globalThis.document = {
      querySelector: () => null,
    };
    assert.deepStrictEqual(getAstroConfig(), {});

    globalThis.document = {
      querySelector: selector => (selector === 'meta[name="astro-config"]'
        ? { content: JSON.stringify({ csrfToken: 'abc123' }) }
        : null),
    };
    assert.deepStrictEqual(getAstroConfig(), { csrfToken: 'abc123' });
  }
  finally {
    globalThis.document = originalDocument;
  }
});

test('request blocks unsafe/external URLs, attaches CSRF header on mutations, and serializes plain objects', async () => {
  const originalDocument = globalThis.document;
  const originalFetch = globalThis.fetch;
  const calls = [];

  try {
    globalThis.document = {
      querySelector: selector => (selector === 'meta[name="astro-config"]'
        ? { content: JSON.stringify({ csrfToken: 'tok-123' }) }
        : null),
    };
    globalThis.fetch = async (url, options) => {
      calls.push({ url, options });
      return new Response('ok');
    };

    for (const badUrl of ['https://evil.com/steal', '//evil.com', 'javascript:alert(1)']) {
      assert.throws(() => request(badUrl, { method: 'POST' }), /Blocked unsafe request URL/);
    }
    assert.strictEqual(calls.length, 0);

    for (const method of ['GET', 'HEAD', 'OPTIONS']) {
      await request('/api/test', { method });
      const last = calls.at(-1);
      assert.strictEqual(last.options.method, method);
      assert.strictEqual(last.options.headers.get('x-astro-csrf-token'), null);
    }

    await request('/logout', { method: 'post' });
    let last = calls.at(-1);
    assert.strictEqual(last.url, '/logout');
    assert.strictEqual(last.options.method, 'POST');
    assert.strictEqual(last.options.headers.get('x-astro-csrf-token'), 'tok-123');
    assert.strictEqual(last.options.body, undefined);

    await request('/api/save', { method: 'POST', body: { a: 1 } });
    last = calls.at(-1);
    assert.strictEqual(last.options.headers.get('x-astro-csrf-token'), 'tok-123');
    assert.strictEqual(last.options.headers.get('content-type'), 'application/json');
    assert.strictEqual(last.options.body, JSON.stringify({ a: 1 }));

    const formData = new FormData();
    formData.set('name', 'Alice');
    await request('/api/form', { method: 'POST', body: formData });
    last = calls.at(-1);
    assert.strictEqual(last.options.headers.get('x-astro-csrf-token'), 'tok-123');
    assert.strictEqual(last.options.headers.get('content-type'), null);
    assert.strictEqual(last.options.body, formData);

    await request('/api/raw', { method: 'POST', body: 'hello' });
    last = calls.at(-1);
    assert.strictEqual(last.options.headers.get('content-type'), null);
    assert.strictEqual(last.options.body, 'hello');
  }
  finally {
    globalThis.document = originalDocument;
    globalThis.fetch = originalFetch;
  }
});

test('isAllowedPartialScriptSrc strictly allows only Astro module script paths', () => {
  assert.strictEqual(isAllowedPartialScriptSrc('/_astro/FileUploadForm.astro_astro_type_script_index_0_lang.nCiv47GB.js', false), true);
  assert.strictEqual(isAllowedPartialScriptSrc('/kit/components/FileUploadForm.astro?astro&type=script&index=0&lang.ts', false), false);
  assert.strictEqual(isAllowedPartialScriptSrc('/_astro/../evil.js', false), false);
  assert.strictEqual(isAllowedPartialScriptSrc('/_astro/foo.js?x=1', false), false);
  assert.strictEqual(isAllowedPartialScriptSrc('https://evil.com/_astro/foo.js', false), false);
  assert.strictEqual(isAllowedPartialScriptSrc('/api/endpoint', false), false);
  assert.strictEqual(isAllowedPartialScriptSrc(null, false), false);
  assert.strictEqual(isAllowedPartialScriptSrc('', false), false);

  assert.strictEqual(isAllowedPartialScriptSrc('/_astro/foo.js', true), true);
  assert.strictEqual(isAllowedPartialScriptSrc('/kit/components/FileUploadForm.astro?astro&type=script&index=0&lang.ts', true), true);
  assert.strictEqual(isAllowedPartialScriptSrc('/app/pages/home.astro?astro&type=script&index=0&lang.js', true), true);
  assert.strictEqual(isAllowedPartialScriptSrc('/src/pages/home.astro?astro&type=script&index=0&lang.ts', true), true);
  assert.strictEqual(isAllowedPartialScriptSrc('/node_modules/astro-kit/kit/components/Form.astro?astro&type=script&index=0&lang.ts', true), true);
  assert.strictEqual(isAllowedPartialScriptSrc('/@fs/home/user/astro-kit/kit/components/Form.astro?astro&type=script&index=0&lang.ts', true), true);
  assert.strictEqual(isAllowedPartialScriptSrc('/src/pages/home.astro?astro&type=script&index=0&lang.ts', false), false);
  assert.strictEqual(isAllowedPartialScriptSrc('/node_modules/astro-kit/kit/components/Form.astro?astro&type=script&index=0&lang.ts', false), false);
  assert.strictEqual(isAllowedPartialScriptSrc('/@fs/home/user/astro-kit/kit/components/Form.astro?astro&type=script&index=0&lang.ts', false), false);
  assert.strictEqual(isAllowedPartialScriptSrc('/node_modules/astro-kit/../evil.astro?astro&type=script&index=0&lang.ts', true), false);
  assert.strictEqual(isAllowedPartialScriptSrc('/@fs/home/user/../evil.astro?astro&type=script&index=0&lang.ts', true), false);
  assert.strictEqual(isAllowedPartialScriptSrc('https://evil.com/kit/a.astro?astro&type=script&index=0&lang.ts', true), false);
  assert.strictEqual(isAllowedPartialScriptSrc('../kit/a.astro?astro&type=script&index=0&lang.ts', true), false);
});

test('partial handles text modes, validates positions, and scrubs unsafe DOM nodes and attributes', () => {
  assert.doesNotThrow(() => partial('<b>hi</b>', null));
  assert.doesNotThrow(() => partial('<b>hi</b>', undefined));

  const textTarget = { textContent: 'old' };
  partial('<b>hi</b>', textTarget, 'text');
  assert.strictEqual(textTarget.textContent, '<b>hi</b>');
  partial(null, textTarget, 'text');
  assert.strictEqual(textTarget.textContent, '');
  partial(undefined, textTarget, 'text');
  assert.strictEqual(textTarget.textContent, '');

  assert.throws(() => partial('<p>x</p>', {}, 'bogusPosition'), RangeError);
  assert.throws(() => partial('<p>x</p>', {}, 'innerHTML'), RangeError);
  assert.throws(() => partial('<p>x</p>', {}, 'afterbegin'), RangeError);

  const originalDocument = globalThis.document;
  try {
    const makeElement = (tagName, attrs = {}) => {
      const attrMap = new Map(Object.entries(attrs));
      return {
        tagName,
        isConnected: true,
        removed: false,
        get attributes() {
          return Array.from(attrMap.entries()).map(([name, value]) => ({ name, value }));
        },
        remove() {
          this.removed = true;
          this.isConnected = false;
        },
        removeAttribute(name) {
          attrMap.delete(name);
        },
        getAttribute(name) {
          return attrMap.get(name);
        },
      };
    };

    let lastElements = [];
    const templateContent = {
      querySelectorAll() {
        return lastElements;
      },
      contains(el) {
        return !el.removed;
      },
    };

    const appendedScripts = [];
    const dispatchedEvents = [];
    globalThis.document = {
      scripts: [],
      dispatchEvent(event) {
        dispatchedEvents.push(event.type);
        return true;
      },
      head: {
        append(el) {
          appendedScripts.push(el);
          globalThis.document.scripts.push({
            type: el.type,
            getAttribute: name => (name === 'src' ? el.src : undefined),
          });
        },
      },
      createElement(tag) {
        if (tag === 'script') {
          return {
            type: '',
            src: '',
            addEventListener() {},
            remove() {},
          };
        }
        assert.strictEqual(tag, 'template');
        return {
          innerHTML: '',
          content: templateContent,
        };
      },
    };

    const scriptEl = makeElement('SCRIPT');
    const moduleScriptEl = makeElement('SCRIPT', {
      type: 'module',
      src: '/_astro/Widget.abc123.js',
    });
    const iframeEl = makeElement('IFRAME');
    const styleEl = makeElement('STYLE');
    const linkEl = makeElement('A', {
      'href': 'javascript:alert(1)',
      'onclick': 'alert(1)',
      'style': 'color:red',
      'data-bs-toggle': 'tooltip',
    });
    const safeMailEl = makeElement('A', {
      'href': 'mailto:user@example.com',
      'data-bs-tooltip': 'Email',
    });
    const imgEl = makeElement('IMG', {
      src: 'data:image/png;base64,abc',
      onerror: 'alert(1)',
    });
    const badSvgImg = makeElement('IMG', {
      src: 'data:image/svg+xml,<svg>',
    });
    const formEl = makeElement('FORM', {
      action: 'https://example.com/save',
      formaction: 'javascript:void(0)',
    });
    const innerInputEl = makeElement('INPUT', { 'data-name': 'item' });
    const innerScriptEl = makeElement('SCRIPT');
    const innerModuleScriptEl = makeElement('SCRIPT', {
      type: 'module',
      src: '/_astro/InsideTemplate.js',
    });
    const innerLinkEl = makeElement('A', {
      href: 'javascript:alert(1)',
      onclick: 'alert(1)',
    });
    const innerElements = [innerInputEl, innerScriptEl, innerModuleScriptEl, innerLinkEl];
    const nestedTemplateEl = {
      ...makeElement('TEMPLATE', {
        class: 'kit-form-input-list-template',
        shadowrootmode: 'open',
        onclick: 'alert(1)',
      }),
      content: {
        querySelectorAll() {
          return innerElements;
        },
        contains(el) {
          return !el.removed;
        },
      },
    };
    lastElements = [scriptEl, moduleScriptEl, iframeEl, styleEl, linkEl, safeMailEl, imgEl, badSvgImg, formEl, nestedTemplateEl];

    const calls = [];
    const target = {
      replaceChildren: frag => calls.push(['replaceChildren', frag]),
      replaceWith: frag => calls.push(['replaceWith', frag]),
      before: frag => calls.push(['before', frag]),
      prepend: frag => calls.push(['prepend', frag]),
      append: frag => calls.push(['append', frag]),
      after: frag => calls.push(['after', frag]),
    };

    partial('<p>test</p>', target, 'insert');
    assert.strictEqual(scriptEl.removed, true);
    assert.strictEqual(moduleScriptEl.removed, true);
    assert.strictEqual(appendedScripts.length, 1);
    assert.strictEqual(appendedScripts[0].type, 'module');
    assert.strictEqual(appendedScripts[0].src, '/_astro/Widget.abc123.js');
    // Calling again with the same module script should be deduplicated.
    lastElements = [makeElement('SCRIPT', { type: 'module', src: '/_astro/Widget.abc123.js' })];
    partial('<p>test2</p>', target, 'insert');
    assert.strictEqual(appendedScripts.length, 1);
    assert.strictEqual(iframeEl.removed, true);
    assert.strictEqual(styleEl.removed, true);
    assert.strictEqual(linkEl.getAttribute('href'), undefined);
    assert.strictEqual(linkEl.getAttribute('onclick'), undefined);
    assert.strictEqual(linkEl.getAttribute('style'), undefined);
    assert.strictEqual(linkEl.getAttribute('data-bs-toggle'), 'tooltip');
    assert.strictEqual(safeMailEl.getAttribute('href'), 'mailto:user@example.com');
    assert.strictEqual(safeMailEl.getAttribute('data-bs-tooltip'), 'Email');
    assert.strictEqual(imgEl.getAttribute('src'), 'data:image/png;base64,abc');
    assert.strictEqual(imgEl.getAttribute('onerror'), undefined);
    assert.strictEqual(badSvgImg.getAttribute('src'), undefined);
    assert.strictEqual(formEl.getAttribute('action'), 'https://example.com/save');
    assert.strictEqual(formEl.getAttribute('formaction'), undefined);
    assert.strictEqual(nestedTemplateEl.removed, false);
    assert.strictEqual(nestedTemplateEl.getAttribute('class'), 'kit-form-input-list-template');
    assert.strictEqual(nestedTemplateEl.getAttribute('shadowrootmode'), undefined);
    assert.strictEqual(nestedTemplateEl.getAttribute('onclick'), undefined);
    assert.strictEqual(innerInputEl.removed, false);
    assert.strictEqual(innerInputEl.getAttribute('data-name'), 'item');
    assert.strictEqual(innerScriptEl.removed, true);
    assert.strictEqual(innerModuleScriptEl.removed, true);
    assert.strictEqual(innerLinkEl.getAttribute('href'), undefined);
    assert.strictEqual(innerLinkEl.getAttribute('onclick'), undefined);

    lastElements = [];
    partial('<p>1</p>', target, 'replace');
    partial('<p>2</p>', target, 'before');
    partial('<p>3</p>', target, 'prepend');
    partial('<p>4</p>', target, 'append');
    partial('<p>5</p>', target, 'after');

    assert.deepStrictEqual(calls.map(([method]) => method), [
      'replaceChildren',
      'replaceChildren',
      'replaceWith',
      'before',
      'prepend',
      'append',
      'after',
    ]);
    assert.strictEqual(dispatchedEvents.length, 7);
    assert.ok(dispatchedEvents.every(type => type === 'astro-kit:partial'));

    const textTarget = { textContent: '' };
    partial('<b>hi</b>', textTarget, 'text');
    assert.strictEqual(textTarget.textContent, '<b>hi</b>');
    assert.strictEqual(dispatchedEvents.length, 8);
    assert.strictEqual(dispatchedEvents[7], 'astro-kit:partial');
  }
  finally {
    globalThis.document = originalDocument;
  }
});

test('theme helpers resolve auto preference, persist cookies, and toggle between light and dark', async () => {
  const originalDocument = globalThis.document;
  const originalWindow = globalThis.window;
  const originalCookieStore = globalThis.cookieStore;

  let currentAttr = null;
  let prefersDark = true;
  const cookieCalls = [];

  globalThis.document = {
    documentElement: {
      getAttribute: name => (name === 'data-bs-theme' ? currentAttr : null),
      setAttribute: (name, value) => {
        if (name === 'data-bs-theme') currentAttr = value;
      },
      removeAttribute: (name) => {
        if (name === 'data-bs-theme') currentAttr = null;
      },
    },
  };
  globalThis.window = {
    matchMedia: query => ({
      matches: query === '(prefers-color-scheme: dark)' ? prefersDark : false,
    }),
  };
  globalThis.cookieStore = {
    set: async opts => cookieCalls.push(['set', opts]),
    delete: async opts => cookieCalls.push(['delete', opts]),
  };

  try {
    // Default (no attribute) resolves to OS preference
    assert.strictEqual(getThemeSetting(), 'auto');
    assert.strictEqual(getTheme(), 'dark');

    prefersDark = false;
    assert.strictEqual(getTheme(), 'light');

    // Toggle from auto (OS light) -> dark
    assert.strictEqual(await toggleTheme(), 'dark');
    assert.strictEqual(getThemeSetting(), 'dark');
    assert.strictEqual(getTheme(), 'dark');
    assert.strictEqual(cookieCalls[0][0], 'set');
    assert.strictEqual(cookieCalls[0][1].name, 'bs-theme');
    assert.strictEqual(cookieCalls[0][1].value, 'dark');
    assert.strictEqual(cookieCalls[0][1].path, '/');
    assert.strictEqual(cookieCalls[0][1].sameSite, 'lax');

    // Toggle from dark -> light
    assert.strictEqual(await toggleTheme(), 'light');
    assert.strictEqual(getThemeSetting(), 'light');
    assert.strictEqual(getTheme(), 'light');
    assert.strictEqual(cookieCalls[1][1].value, 'light');

    // Reset back to auto deletes cookie and removes attribute
    assert.strictEqual(await setTheme('auto'), 'auto');
    assert.strictEqual(getThemeSetting(), 'auto');
    assert.strictEqual(cookieCalls[2][0], 'delete');
    assert.deepStrictEqual(cookieCalls[2][1], { name: 'bs-theme', path: '/' });

    // Toggle from auto (OS dark) -> light
    prefersDark = true;
    assert.strictEqual(getTheme(), 'dark');
    assert.strictEqual(await toggleTheme(), 'light');
    assert.strictEqual(getThemeSetting(), 'light');

    // Invalid theme rejected
    await assert.rejects(() => setTheme('sepia'), RangeError);
  }
  finally {
    globalThis.document = originalDocument;
    globalThis.window = originalWindow;
    globalThis.cookieStore = originalCookieStore;
  }
});

test('logout posts to endpoint with CSRF token and redirects to safe logoutUrl', async () => {
  const originalFetch = globalThis.fetch;
  const originalDocument = globalThis.document;
  const originalWindow = globalThis.window;
  const originalLocation = globalThis.location;

  const fetchCalls = [];
  const assignedUrls = [];
  let nextResponse = {
    ok: true,
    status: 200,
    json: async () => ({ logoutUrl: 'https://auth.example.com/logout?client_id=abc' }),
  };

  globalThis.fetch = async (url, init) => {
    fetchCalls.push([url, init]);
    return nextResponse;
  };
  globalThis.document = {
    querySelector: selector => (selector === 'meta[name="astro-config"]'
      ? { content: JSON.stringify({ csrfToken: 'tok-123' }) }
      : null),
  };
  globalThis.location = { origin: 'https://app.example.com' };
  globalThis.window = {
    location: {
      origin: 'https://app.example.com',
      assign: url => assignedUrls.push(url),
    },
  };

  try {
    // Default endpoint posts to /logout with CSRF token and redirects
    const res1 = await logout();
    assert.strictEqual(res1, nextResponse);
    assert.strictEqual(fetchCalls[0][0], '/logout');
    assert.strictEqual(fetchCalls[0][1].method, 'POST');
    assert.strictEqual(fetchCalls[0][1].headers.get('x-astro-csrf-token'), 'tok-123');
    assert.deepStrictEqual(assignedUrls, ['https://auth.example.com/logout?client_id=abc']);

    // Custom endpoint URL
    const res2 = await logout('/custom-logout');
    assert.strictEqual(res2, nextResponse);
    assert.strictEqual(fetchCalls[1][0], '/custom-logout');
    assert.strictEqual(fetchCalls[1][1].method, 'POST');
    assert.strictEqual(assignedUrls.length, 2);

    // Non-OK response does not redirect and returns response
    nextResponse = { ok: false, status: 500 };
    const res3 = await logout();
    assert.strictEqual(res3, nextResponse);
    assert.strictEqual(assignedUrls.length, 2);

    // Unsafe logoutUrl throws and does not redirect
    nextResponse = {
      ok: true,
      status: 200,
      json: async () => ({ logoutUrl: 'javascript:alert(1)' }),
    };
    await assert.rejects(() => logout(), /Blocked unsafe logout URL/);
    assert.strictEqual(assignedUrls.length, 2);

    // External endpoint URL is blocked by request()'s same-origin check
    await assert.rejects(() => logout('https://evil.example/logout'), /Blocked unsafe request URL/);
  }
  finally {
    globalThis.fetch = originalFetch;
    globalThis.document = originalDocument;
    globalThis.window = originalWindow;
    globalThis.location = originalLocation;
  }
});
