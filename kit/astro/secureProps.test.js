import test from 'node:test';
import assert from 'node:assert';

import { createKey, encodeKey } from '@astrojs/runtime/_internal/core/encryption.js';
import { SESSION_COOKIE_NAME } from './session-config.js';

if (!process.env.ASTRO_KEY) {
  process.env.ASTRO_KEY = await encodeKey(await createKey());
}

const {
  default: secureProps,
  toSecureProps,
  fromSecureProps,
  toActionProps,
  fromActionProps,
  toSecureUrl,
} = await import('./secureProps.js');

function mockContext({ pathname = '/', search = '', sessionId, props } = {}) {
  return {
    url: new URL(`https://example.com${pathname}${search}`),
    cookies: {
      get(name) {
        return name === SESSION_COOKIE_NAME && sessionId ? { value: sessionId } : undefined;
      },
    },
    props,
  };
}

test('toSecureProps and fromSecureProps round-trip rich types and reject tampering or wrong AAD', async () => {
  const payload = {
    date: new Date('2026-07-01T17:00:00Z'),
    map: new Map([['a', 1]]),
    set: new Set(['x', 'y']),
  };

  const first = await toSecureProps(payload, 'cookie:cognito-state');
  const second = await toSecureProps(payload, 'cookie:cognito-state');

  assert.notStrictEqual(first, second);
  assert.deepStrictEqual(await fromSecureProps(first, 'cookie:cognito-state'), payload);

  const tampered = first.slice(0, -1) + (first.endsWith('A') ? 'B' : 'A');
  await assert.rejects(() => fromSecureProps(tampered, 'cookie:cognito-state'));
  await assert.rejects(() => fromSecureProps(first, 'cookie:other'));
});

test('toActionProps and fromActionProps bind to action name and session ID', async () => {
  const ctxA = mockContext({ sessionId: 'session-a' });
  const ctxB = mockContext({ sessionId: 'session-b' });
  const anon = mockContext();

  const cipherText = await toActionProps(ctxA, 'examples.save', { id: 42 });
  assert.deepStrictEqual(await fromActionProps(ctxA, 'examples.save', cipherText), { id: 42 });

  await assert.rejects(() => fromActionProps(ctxA, 'examples.other', cipherText));
  await assert.rejects(() => fromActionProps(ctxB, 'examples.save', cipherText));

  const cookieCipher = await toSecureProps({ id: 42 }, 'cookie:cognito-state');
  await assert.rejects(() => fromActionProps(ctxA, 'examples.save', cookieCipher));

  const url = new URL(`https://example.com${await toSecureUrl(ctxA, '/partial', { props: { id: 42 } })}`);
  await assert.rejects(() => fromActionProps(ctxA, 'examples.save', url.searchParams.get('_p')));

  assert.throws(() => toActionProps(anon, 'examples.save', { id: 42 }), /active session is required/i);
  assert.throws(() => fromActionProps(anon, 'examples.save', cipherText), /active session is required/i);
});

test('toSecureUrl and secureProps bind to URL pathname and session ID', async () => {
  const ctxA = mockContext({ sessionId: 'session-a' });
  const anon = mockContext();

  assert.strictEqual(await toSecureUrl(ctxA, undefined, { props: { id: 1 } }), undefined);

  const secureUrl = await toSecureUrl(ctxA, '/examples/partial?keep=yes', {
    props: { id: 99, filter: 'active' },
    params: { page: '2' },
  });
  const parsed = new URL(`https://example.com${secureUrl}`);

  assert.strictEqual(parsed.pathname, '/examples/partial');
  assert.strictEqual(parsed.searchParams.get('keep'), 'yes');
  assert.strictEqual(parsed.searchParams.get('page'), '2');
  assert.ok(parsed.searchParams.get('_p'));

  const matchingCtx = mockContext({ pathname: parsed.pathname, search: parsed.search, sessionId: 'session-a' });
  assert.deepStrictEqual(await secureProps(matchingCtx, { required: true }), { id: 99, filter: 'active' });

  const wrongPathCtx = mockContext({ pathname: '/examples/other', search: parsed.search, sessionId: 'session-a' });
  await assert.rejects(() => secureProps(wrongPathCtx, { required: true }));

  const wrongSessionCtx = mockContext({ pathname: parsed.pathname, search: parsed.search, sessionId: 'session-b' });
  await assert.rejects(() => secureProps(wrongSessionCtx, { required: true }));

  const actionCipher = await toActionProps(ctxA, 'examples.save', { id: 99 });
  const swappedActionCtx = mockContext({
    pathname: parsed.pathname,
    search: `?_p=${encodeURIComponent(actionCipher)}`,
    sessionId: 'session-a',
  });
  await assert.rejects(() => secureProps(swappedActionCtx, { required: true }));

  const tamperedCtx = mockContext({
    pathname: parsed.pathname,
    search: `?_p=${encodeURIComponent(parsed.searchParams.get('_p') + 'x')}`,
    sessionId: 'session-a',
  });
  await assert.rejects(() => secureProps(tamperedCtx, { required: true }));

  const noSessionCtx = mockContext({ pathname: parsed.pathname, search: parsed.search });
  await assert.rejects(() => secureProps(noSessionCtx, { required: true }), /active session is required/i);
  await assert.rejects(() => toSecureUrl(anon, '/examples/partial', { props: { id: 1 } }), /active session is required/i);
});

test('secureProps falls back to context.props unless required is true', async () => {
  const withProps = mockContext({ pathname: '/examples/partial', sessionId: 'session-a', props: { query: { id: 1 } } });
  assert.deepStrictEqual(await secureProps(withProps), { query: { id: 1 } });

  const withoutProps = mockContext({ pathname: '/examples/partial', sessionId: 'session-a' });
  assert.deepStrictEqual(await secureProps(withoutProps), {});

  await assert.rejects(() => secureProps(withoutProps, { required: true }));
});

test('toSecureProps throws a clear error when ASTRO_KEY is missing', async () => {
  const originalKey = process.env.ASTRO_KEY;
  delete process.env.ASTRO_KEY;
  try {
    await assert.rejects(
      () => toSecureProps({ ok: true }, 'test:aad'),
      /ASTRO_KEY environment variable is required/,
    );
  }
  finally {
    if (originalKey !== undefined) process.env.ASTRO_KEY = originalKey;
  }
});
