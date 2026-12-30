import test from 'node:test';
import assert from 'node:assert';

import { toRoutePattern, createModuleHandler } from './module.js';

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
