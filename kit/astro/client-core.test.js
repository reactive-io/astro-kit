import test from 'node:test';
import assert from 'node:assert';

import { isSafeUrl, getAstroConfig, callbacks, request } from './client-core.js';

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
