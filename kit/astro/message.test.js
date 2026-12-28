import test from 'node:test';
import assert from 'node:assert';

import { createKey, encodeKey } from '@astrojs/runtime/_internal/core/encryption.js';

if (!process.env.ASTRO_KEY) {
  process.env.ASTRO_KEY = await encodeKey(await createKey());
}

const { toSecureProps } = await import('./secureProps.js');
const {
  toMessageUrl,
  redirectMessage,
  getMessage,
} = await import('./message.js');

function mockContext(target = '/message') {
  return {
    url: new URL(target, 'https://example.com'),
    redirect(location) {
      return { redirect: location };
    },
  };
}

test('toMessageUrl and getMessage round-trip custom values via _p query param', async () => {
  const messageUrl = await toMessageUrl({
    title: 'Authentication Error',
    body: 'Login page has expired.',
    link: {
      href: '/login',
      icon: 'arrow-left-circle-fill',
      text: 'Go to Login',
    },
  });

  const parsed = new URL(messageUrl, 'https://example.com');
  assert.strictEqual(parsed.pathname, '/message');
  assert.ok(parsed.searchParams.get('_p'));

  const message = await getMessage(mockContext(messageUrl));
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

test('toMessageUrl applies defaults and preserves explicit icon: null', async () => {
  const defaultUrl = await toMessageUrl({});
  assert.deepStrictEqual(await getMessage(mockContext(defaultUrl)), {
    title: 'No Message',
    body: 'There is no message to display.',
    link: {
      href: '/',
      icon: 'house-fill',
      text: 'Go Home',
    },
  });

  const partialUrl = await toMessageUrl({
    title: 'Notice',
    body: 'Partial link test.',
    link: {
      text: 'Continue',
      icon: null,
    },
  });
  assert.deepStrictEqual(await getMessage(mockContext(partialUrl)), {
    title: 'Notice',
    body: 'Partial link test.',
    link: {
      href: '/',
      icon: null,
      text: 'Continue',
    },
  });
});

test('redirectMessage redirects to /message?_p=... and decodes back', async () => {
  const ctx = mockContext();

  const res = await redirectMessage(ctx, {
    title: 'Saved',
    body: 'Your changes were saved.',
  });

  assert.match(res.redirect, /^\/message\?_p=.+/);
  assert.deepStrictEqual(await getMessage(mockContext(res.redirect)), {
    title: 'Saved',
    body: 'Your changes were saved.',
    link: {
      href: '/',
      icon: 'house-fill',
      text: 'Go Home',
    },
  });
});

test('getMessage returns default empty message when _p is missing, expired, tampered, or wrong AAD', async () => {
  const expectedEmpty = {
    title: 'No Message',
    body: 'There is no message to display.',
    link: {
      href: '/',
      icon: 'house-fill',
      text: 'Go Home',
    },
  };

  // Missing _p
  assert.deepStrictEqual(await getMessage(mockContext('/message')), expectedEmpty);

  // Expired _p
  const expiredUrl = await toMessageUrl({ title: 'Old', body: 'Expired', expiresIn: -1 });
  assert.deepStrictEqual(await getMessage(mockContext(expiredUrl)), expectedEmpty);

  // Tampered _p
  assert.deepStrictEqual(await getMessage(mockContext('/message?_p=not-a-valid-ciphertext')), expectedEmpty);

  // Wrong AAD
  const wrongAadCipher = await toSecureProps({ ...expectedEmpty, exp: Date.now() + 60_000 }, 'url:/message:other-app');
  const wrongAadParams = new URLSearchParams({ _p: wrongAadCipher });
  assert.deepStrictEqual(await getMessage(mockContext(`/message?${wrongAadParams}`)), expectedEmpty);

  // Wrong pathname
  const validUrl = new URL(await toMessageUrl({ title: 'Hi', body: 'Hello' }), 'https://example.com');
  assert.deepStrictEqual(await getMessage(mockContext(`/other${validUrl.search}`)), expectedEmpty);
});
