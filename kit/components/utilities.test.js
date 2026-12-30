import test from 'node:test';
import assert from 'node:assert';

import { htmlKey, byteSize, isSafeUrl, isAllowedPartialScriptSrc, partial, createBuildPath, isPathActive, callbacks } from './utilities.js';

test('htmlKey converts paths, camelCase, digits, and acronyms to kebab-case', () => {
  assert.strictEqual(htmlKey('kit-form-input', '/examples/forms/form_large'), 'kit-form-input-examples-forms-form-large');
  assert.strictEqual(htmlKey('firstName', 'lastName'), 'first-name-last-name');
  assert.strictEqual(htmlKey('s3Bucket', 'HTMLString'), 's3-bucket-html-string');
  assert.strictEqual(htmlKey('item', undefined, null, 0), 'item-0');
  assert.strictEqual(htmlKey('---foo__bar!@#baz---'), 'foo-bar-baz');
});

test('byteSize formats units accurately and handles invalid inputs', () => {
  assert.strictEqual(byteSize(0), '0 B');
  assert.strictEqual(byteSize(512), '512 B');
  assert.strictEqual(byteSize(1024), '1 KB');
  assert.strictEqual(byteSize(1536), '1.5 KB');
  assert.strictEqual(byteSize(1024 * 1024), '1 MB');
  assert.strictEqual(byteSize(Math.round(1.01 * 1024 * 1024)), '1.01 MB');
  assert.strictEqual(byteSize(2 * 1024 * 1024 * 1024), '2 GB');
  assert.strictEqual(byteSize(1024 * 1024 * 1024 * 1024), '1 TB');
  assert.strictEqual(byteSize(null), '0 B');
  assert.strictEqual(byteSize(undefined), '0 B');
  assert.strictEqual(byteSize(NaN), '0 B');
  assert.strictEqual(byteSize(-5), '0 B');
});

test('createBuildPath resolves params, joins segments, and normalizes slashes', () => {
  const examples = createBuildPath('/examples/');
  assert.strictEqual(examples('forms', 'form_large'), '/examples/forms/form_large');
  assert.strictEqual(examples('/forms/', '/form_large/'), '/examples/forms/form_large');
  assert.strictEqual(examples('forms//nested', '', null, undefined, false, 0), '/examples/forms/nested/0');

  const root = createBuildPath();
  assert.strictEqual(root(), '/');
  assert.strictEqual(root(''), '/');

  const user = createBuildPath('/users/[id]/[[...tab]]', { id: '42', tab: 'settings' });
  assert.strictEqual(user('security'), '/users/42/settings/security');

  const catchAll = createBuildPath('/docs/[...slug]', { slug: 'a/b' });
  assert.strictEqual(catchAll('c'), '/docs/a/b/c');

  const optionalMissing = createBuildPath('/users/[id]/[[...tab]]', { id: '42', tab: undefined });
  assert.strictEqual(optionalMissing(), '/users/42');
});

test('isPathActive matches exact and nested paths without false prefixes', () => {
  assert.strictEqual(isPathActive('/examples/forms', '/examples/forms'), true);
  assert.strictEqual(isPathActive('/examples/forms/', '/examples/forms'), true);
  assert.strictEqual(isPathActive('/examples/forms/large', '/examples/forms'), true);
  assert.strictEqual(isPathActive('/examples/forms-extra', '/examples/forms'), false);
  assert.strictEqual(isPathActive('/', '/'), true);
  assert.strictEqual(isPathActive('/home', '/'), false);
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
    globalThis.document = {
      scripts: [],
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
  }
  finally {
    globalThis.document = originalDocument;
  }
});
