import test from 'node:test';
import assert from 'node:assert';

import { toRoutePattern, createModuleHandler } from './module-core.js';

test('toRoutePattern converts /app/pages file entries to Astro route patterns', () => {
  assert.strictEqual(toRoutePattern('/app/pages/index.js'), '/');
  assert.strictEqual(toRoutePattern('/app/pages/privacy.astro'), '/privacy');
  assert.strictEqual(toRoutePattern('/app/pages/examples/components/other/index.astro'), '/examples/components/other');
  assert.strictEqual(toRoutePattern('/app/pages/index-info.astro'), '/index-info');
  assert.strictEqual(toRoutePattern('/app/pages/index/foo.astro'), '/index/foo');
  assert.strictEqual(toRoutePattern('/app/pages/users/[id].astro'), '/users/[id]');
  assert.strictEqual(toRoutePattern('/app/pages/docs/[...slug].astro'), '/docs/[...slug]');
  assert.strictEqual(toRoutePattern('/app/pages/robots.txt.js'), '/robots.txt');
});

test('toRoutePattern supports custom pagesDir such as /src/pages', () => {
  assert.strictEqual(toRoutePattern('/src/pages/index.astro', '/src/pages'), '/');
  assert.strictEqual(toRoutePattern('/src/pages/about.astro', '/src/pages'), '/about');
  assert.strictEqual(toRoutePattern('/src/pages/blog/[slug]/index.astro', 'src/pages/'), '/blog/[slug]');
});

test('createModuleHandler attaches exported metadata to context.locals.module and calls next', async () => {
  const privacyMod = { authenticated: false };
  const adminMod = { administered: true };
  const handler = createModuleHandler({
    '/app/pages/privacy.astro': privacyMod,
    '/app/pages/admin/users.astro': adminMod,
  });

  const privacyContext = { routePattern: '/privacy', locals: {} };
  const privacyResponse = await handler(privacyContext, async () => new Response('privacy'));
  assert.strictEqual(privacyContext.locals.module, privacyMod);
  assert.strictEqual(privacyContext.locals.module.authenticated, false);
  assert.strictEqual(await privacyResponse.text(), 'privacy');

  const adminContext = { routePattern: '/admin/users', locals: {} };
  const adminResponse = await handler(adminContext, async () => new Response('admin'));
  assert.strictEqual(adminContext.locals.module, adminMod);
  assert.strictEqual(adminContext.locals.module.administered, true);
  assert.strictEqual(await adminResponse.text(), 'admin');

  const actionContext = { routePattern: '/_actions/example', locals: {} };
  const actionResponse = await handler(actionContext, async () => new Response('action'));
  assert.strictEqual(actionContext.locals.module, undefined);
  assert.strictEqual(await actionResponse.text(), 'action');
});

test('createModuleHandler works with custom pagesDir', async () => {
  const homeMod = { authenticated: false };
  const handler = createModuleHandler({
    '/src/pages/index.astro': homeMod,
  }, '/src/pages');

  const context = { routePattern: '/', locals: {} };
  const response = await handler(context, async () => new Response('home'));
  assert.strictEqual(context.locals.module, homeMod);
  assert.strictEqual(await response.text(), 'home');
});

test('createModuleHandler resolves injectedPages and lets host pages override them', async () => {
  const injectedHealth = { authenticated: false };
  const injectedAuthorize = { authenticated: false };
  const injectedIndex = { authenticated: false };
  const hostIndex = { authenticated: true };

  const handler = createModuleHandler(
    { '/app/pages/index.astro': hostIndex },
    '/app/pages',
    {
      '/health': injectedHealth,
      '/authorize': injectedAuthorize,
      '/': injectedIndex,
    },
  );

  const healthContext = { routePattern: '/health', locals: {} };
  await handler(healthContext, async () => new Response('ok'));
  assert.strictEqual(healthContext.locals.module, injectedHealth);

  const authContext = { routePattern: '/authorize', locals: {} };
  await handler(authContext, async () => new Response('auth'));
  assert.strictEqual(authContext.locals.module, injectedAuthorize);

  const indexContext = { routePattern: '/', locals: {} };
  await handler(indexContext, async () => new Response('host'));
  assert.strictEqual(indexContext.locals.module, hostIndex);
});
