import test from 'node:test';
import assert from 'node:assert';

import { createKey, encodeKey } from '@astrojs/runtime/_internal/core/encryption.js';
import pkg from '../../package.json' with { type: 'json' };

if (!process.env.ASTRO_KEY) {
  process.env.ASTRO_KEY = await encodeKey(await createKey());
}

const {
  setMessage,
  redirectMessage,
  getMessage,
  deleteMessage,
} = await import('./message.js');

function mockContext() {
  const store = new Map();
  const setCalls = [];
  const deleteCalls = [];

  return {
    setCalls,
    deleteCalls,
    cookies: {
      get(name) {
        return store.has(name) ? { value: store.get(name) } : undefined;
      },
      set(name, value, options) {
        store.set(name, value);
        setCalls.push({ name, value, options });
      },
      delete(name, options) {
        store.delete(name);
        deleteCalls.push({ name, options });
      },
    },
    redirect(target) {
      return { redirect: target };
    },
  };
}

test('setMessage and getMessage round-trip custom values and cookie options', async () => {
  const ctx = mockContext();

  await setMessage(ctx, {
    title: 'Authentication Error',
    body: 'Login page has expired.',
    link: {
      href: '/login',
      icon: 'arrow-left-circle-fill',
      text: 'Go to Login',
    },
  });

  assert.strictEqual(ctx.setCalls.length, 1);
  assert.strictEqual(ctx.setCalls[0].name, `${pkg.name}-message`);
  assert.deepStrictEqual(ctx.setCalls[0].options, {
    sameSite: 'lax',
    secure: true,
    httpOnly: true,
    path: '/message',
    maxAge: 600,
  });

  const message = await getMessage(ctx);
  assert.deepStrictEqual(message, {
    title: 'Authentication Error',
    body: 'Login page has expired.',
    link: {
      href: '/login',
      icon: 'arrow-left-circle-fill',
      text: 'Go to Login',
    },
  });
});

test('setMessage applies defaults and preserves explicit icon: null', async () => {
  const ctx = mockContext();

  await setMessage(ctx, {});
  assert.deepStrictEqual(await getMessage(ctx), {
    title: 'No Message',
    body: 'There is no message to display.',
    link: {
      href: '/',
      icon: 'house-fill',
      text: 'Go Home',
    },
  });

  await setMessage(ctx, {
    title: 'Notice',
    body: 'Partial link test.',
    link: {
      text: 'Continue',
      icon: null,
    },
  });
  assert.deepStrictEqual(await getMessage(ctx), {
    title: 'Notice',
    body: 'Partial link test.',
    link: {
      href: '/',
      icon: null,
      text: 'Continue',
    },
  });
});

test('redirectMessage sets the cookie and redirects to /message', async () => {
  const ctx = mockContext();

  const res = await redirectMessage(ctx, {
    title: 'Saved',
    body: 'Your changes were saved.',
  });

  assert.deepStrictEqual(res, { redirect: '/message' });
  assert.strictEqual(ctx.setCalls.length, 1);
  assert.deepStrictEqual(await getMessage(ctx), {
    title: 'Saved',
    body: 'Your changes were saved.',
    link: {
      href: '/',
      icon: 'house-fill',
      text: 'Go Home',
    },
  });
});

test('getMessage returns default empty message when missing, expired, or tampered', async () => {
  const expectedEmpty = {
    title: 'No Message',
    body: 'There is no message to display.',
    link: {
      href: '/',
      icon: 'house-fill',
      text: 'Go Home',
    },
  };

  // Missing cookie
  const missingCtx = mockContext();
  assert.deepStrictEqual(await getMessage(missingCtx), expectedEmpty);
  assert.strictEqual(missingCtx.deleteCalls.length, 0);

  // Expired cookie
  const expiredCtx = mockContext();
  await setMessage(expiredCtx, { title: 'Old', body: 'Expired', expiresIn: -1 });
  assert.deepStrictEqual(await getMessage(expiredCtx), expectedEmpty);
  assert.deepStrictEqual(expiredCtx.deleteCalls, [
    { name: `${pkg.name}-message`, options: { path: '/message' } },
  ]);

  // Tampered cookie
  const tamperedCtx = mockContext();
  tamperedCtx.cookies.set(`${pkg.name}-message`, 'not-a-valid-ciphertext');
  assert.deepStrictEqual(await getMessage(tamperedCtx), expectedEmpty);
  assert.deepStrictEqual(tamperedCtx.deleteCalls, [
    { name: `${pkg.name}-message`, options: { path: '/message' } },
  ]);
});

test('deleteMessage deletes the message cookie scoped to /message', () => {
  const ctx = mockContext();
  ctx.cookies.set(`${pkg.name}-message`, 'value');

  deleteMessage(ctx);

  assert.strictEqual(ctx.cookies.get(`${pkg.name}-message`), undefined);
  assert.deepStrictEqual(ctx.deleteCalls, [
    { name: `${pkg.name}-message`, options: { path: '/message' } },
  ]);
});
