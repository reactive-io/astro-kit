import test from 'node:test';
import assert from 'node:assert';
import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import astroKit from './integration.js';

function runSetup(integration, config) {
  let updated;
  const injected = [];
  integration.hooks['astro:config:setup']({
    config,
    updateConfig(next) {
      updated = next;
    },
    injectRoute(route) {
      injected.push(route);
    },
  });
  return { updated, injected };
}

test('astroKit resolves appName from host package.json, injects default routes, and configures virtual pages plugin', () => {
  const dir = mkdtempSync(join(tmpdir(), 'astro-kit-int-'));
  try {
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: '@acme/my-app' }));
    const rootUrl = pathToFileURL(`${dir}/`);
    const srcDirUrl = pathToFileURL(`${dir}/app/`);

    const { updated, injected } = runSetup(astroKit(), { root: rootUrl, srcDir: srcDirUrl });

    assert.deepStrictEqual(updated.vite.ssr.noExternal, ['astro-kit']);
    assert.strictEqual(updated.vite.build.assetsInlineLimit, 0);
    assert.strictEqual(updated.vite.define.__ASTRO_KIT_APP_NAME__, JSON.stringify('my-app'));
    assert.strictEqual(updated.vite.define.__ASTRO_KIT_SESSION_COOKIE_NAME__, JSON.stringify('my-app-session'));
    assert.strictEqual(updated.session.cookie.name, 'my-app-session');
    assert.strictEqual(updated.build.inlineStylesheets, 'never');
    assert.strictEqual(updated.prefetch, false);

    assert.deepStrictEqual(
      injected.map(r => r.pattern),
      ['/health', '/authorize', '/logout', '/'],
    );
    assert.ok(injected.every(r => r.prerender === false));

    const plugin = updated.vite.plugins[0];
    assert.strictEqual(plugin.resolveId('virtual:astro-kit/pages'), '\0virtual:astro-kit/pages');
    assert.strictEqual(plugin.resolveId('virtual:other'), undefined);
    const loaded = plugin.load('\0virtual:astro-kit/pages');
    assert.match(loaded, /export const pagesDir = "\/app\/pages";/);
    assert.match(loaded, /"\/app\/pages\/\*\*\/\*\.\{astro,js,ts,md,mdx\}"/);
    assert.match(loaded, /import \* as __injected_0 from "astro-kit\/routes\/health\.js";/);
    assert.match(loaded, /"\/health": __injected_0,/);
    assert.match(loaded, /"\/authorize": __injected_1,/);
    assert.match(loaded, /"\/logout": __injected_2,/);
    assert.match(loaded, /"\/": __injected_3,/);
  }
  finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('astroKit honors explicit name, cookieName, /src/pages, and feature flags', () => {
  const dir = mkdtempSync(join(tmpdir(), 'astro-kit-int-'));
  try {
    const rootUrl = pathToFileURL(`${dir}/`);
    const srcDirUrl = pathToFileURL(`${dir}/src/`);

    const { updated, injected } = runSetup(
      astroKit({
        name: 'custom-app',
        cookieName: 'custom_sid',
        session: false,
        cognito: false,
        s3: false,
        dynamodbSession: false,
      }),
      { root: rootUrl, srcDir: srcDirUrl },
    );

    assert.strictEqual(updated.vite.define.__ASTRO_KIT_APP_NAME__, JSON.stringify('custom-app'));
    assert.strictEqual(updated.vite.define.__ASTRO_KIT_SESSION_COOKIE_NAME__, JSON.stringify('custom_sid'));
    assert.strictEqual(updated.session, undefined);

    const schemaKeys = Object.keys(updated.env.schema).sort();
    assert.deepStrictEqual(schemaKeys, ['APP_DEFAULT_TIMEZONE', 'APP_NAME', 'AWS_REGION']);

    assert.deepStrictEqual(injected.map(r => r.pattern), ['/health']);

    const plugin = updated.vite.plugins[0];
    const loaded = plugin.load('\0virtual:astro-kit/pages');
    assert.match(loaded, /export const pagesDir = "\/src\/pages";/);
  }
  finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('astroKit skips disabled routes and routes overridden by host pages', () => {
  const dir = mkdtempSync(join(tmpdir(), 'astro-kit-int-'));
  try {
    mkdirSync(join(dir, 'app', 'pages'), { recursive: true });
    writeFileSync(join(dir, 'app', 'pages', 'index.astro'), '<p>custom</p>');

    const rootUrl = pathToFileURL(`${dir}/`);
    const srcDirUrl = pathToFileURL(`${dir}/app/`);

    const { injected: overridden } = runSetup(astroKit(), { root: rootUrl, srcDir: srcDirUrl });
    assert.deepStrictEqual(overridden.map(r => r.pattern), ['/health', '/authorize', '/logout']);

    const { injected: partial } = runSetup(astroKit({ routes: { health: false } }), { root: rootUrl, srcDir: srcDirUrl });
    assert.deepStrictEqual(partial.map(r => r.pattern), ['/authorize', '/logout']);

    const { injected: none, updated } = runSetup(astroKit({ routes: false }), { root: rootUrl, srcDir: srcDirUrl });
    assert.deepStrictEqual(none, []);
    assert.match(updated.vite.plugins[0].load('\0virtual:astro-kit/pages'), /export const injectedPages = \{\};/);
  }
  finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('astroKit overrides default @astrojs/node fs-lite session driver', () => {
  const { updated } = runSetup(
    astroKit(),
    {
      session: {
        driver: {
          entrypoint: 'unstorage/drivers/fs-lite',
          config: { base: 'node_modules/.astro/sessions' },
        },
      },
    },
  );

  assert.strictEqual(updated.session.cookie.name, 'astro-kit-session');
  assert.match(String(updated.session.driver.entrypoint), /dynamodb-session-driver\.js$/);
});

test('astroKit respects existing custom session driver, inlineStylesheets: false, prefetch, and envSchema: false', () => {
  const customDriver = { entrypoint: 'custom' };
  const { updated } = runSetup(
    astroKit({ envSchema: false, inlineStylesheets: false }),
    {
      build: { inlineStylesheets: 'auto' },
      prefetch: true,
      session: { driver: customDriver },
    },
  );

  assert.strictEqual(updated.build, undefined);
  assert.strictEqual(updated.prefetch, undefined);
  assert.strictEqual(updated.session, undefined);
  assert.strictEqual(updated.env, undefined);
  assert.strictEqual(updated.vite.define.__ASTRO_KIT_APP_NAME__, JSON.stringify('astro-kit'));
  assert.strictEqual(updated.vite.define.__ASTRO_KIT_SESSION_COOKIE_NAME__, JSON.stringify('astro-kit-session'));
});
