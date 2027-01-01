import test from 'node:test';
import assert from 'node:assert';
import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import astroKit from './integration.js';
import { assertUtcTimezone } from '../middleware/utc-core.js';

function runSetup(integration, config) {
  let updated;
  const injected = [];
  const middlewares = [];
  integration.hooks['astro:config:setup']({
    config,
    updateConfig(next) {
      updated = next;
    },
    injectRoute(route) {
      injected.push(route);
    },
    addMiddleware(middleware) {
      middlewares.push(middleware);
    },
  });
  return { updated, injected, middlewares };
}

test('astroKit resolves appName from host package.json, injects default routes, and configures virtual pages plugin', () => {
  const dir = mkdtempSync(join(tmpdir(), 'astro-kit-int-'));
  try {
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: '@acme/my-app' }));
    const rootUrl = pathToFileURL(`${dir}/`);
    const srcDirUrl = pathToFileURL(`${dir}/app/`);

    const { updated, injected, middlewares } = runSetup(astroKit(), { root: rootUrl, srcDir: srcDirUrl });

    assert.strictEqual(middlewares.length, 2);
    assert.strictEqual(middlewares[0].order, 'pre');
    assert.match(String(middlewares[0].entrypoint), /middleware\/pre\.js$/);
    assert.strictEqual(middlewares[1].order, 'post');
    assert.match(String(middlewares[1].entrypoint), /middleware\/post\.js$/);

    assert.deepStrictEqual(updated.vite.optimizeDeps.exclude, ['astro-kit', 'astro-kit/astro/client']);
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

    const cspPlugin = updated.vite.plugins[1];
    assert.strictEqual(cspPlugin.resolveId('virtual:astro-kit/csp'), '\0virtual:astro-kit/csp');
    assert.strictEqual(cspPlugin.resolveId('virtual:other'), undefined);
    const cspLoaded = cspPlugin.load('\0virtual:astro-kit/csp');
    assert.match(cspLoaded, /import \{ AWS_REGION, AWS_S3_DEFAULT_BUCKET_NAME \} from 'astro:env\/server';/);
    assert.match(cspLoaded, /export const cspEnabled = true;/);
    assert.match(cspLoaded, /export const defaultS3Bucket = AWS_S3_DEFAULT_BUCKET_NAME;/);
    assert.match(cspLoaded, /export const awsRegion = AWS_REGION;/);
    assert.match(cspLoaded, /export const extraS3Buckets = \[\];/);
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
    assert.deepStrictEqual(schemaKeys, ['APP_DEFAULT_TIMEZONE', 'AWS_PROFILE', 'AWS_REGION']);
    assert.strictEqual(process.env.TZ, 'UTC');
    assert.strictEqual(updated.env.schema.APP_DEFAULT_TIMEZONE.default, 'US/Eastern');
    assert.strictEqual(updated.env.schema.AWS_REGION.default, 'us-east-1');
    assert.strictEqual(updated.env.schema.AWS_PROFILE.optional, true);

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

test('astroKit configures virtual csp plugin for s3Buckets, custom csp, s3: false, csp: false, and middleware: false', () => {
  const { updated: custom, middlewares: customMiddlewares } = runSetup(
    astroKit({
      s3Buckets: ['extra-bucket', { bucket: 'west-bucket', region: 'us-west-2' }],
      csp: { imgSrc: ['https://*.googleusercontent.com'] },
    }),
    {},
  );
  assert.strictEqual(customMiddlewares.length, 2);
  const customCsp = custom.vite.plugins[1].load('\0virtual:astro-kit/csp');
  assert.match(customCsp, /import \{ AWS_REGION, AWS_S3_DEFAULT_BUCKET_NAME \} from 'astro:env\/server';/);
  assert.match(customCsp, /"imgSrc":\["https:\/\/\*\.googleusercontent\.com"\]/);
  assert.match(customCsp, /"extra-bucket"/);
  assert.match(customCsp, /"west-bucket"/);

  const { updated: noS3 } = runSetup(astroKit({ s3: false }), {});
  const noS3Csp = noS3.vite.plugins[1].load('\0virtual:astro-kit/csp');
  assert.doesNotMatch(noS3Csp, /astro:env\/server/);
  assert.match(noS3Csp, /export const defaultS3Bucket = undefined;/);
  assert.match(noS3Csp, /export const awsRegion = undefined;/);

  const { updated: noCsp, middlewares: noCspMiddlewares } = runSetup(
    astroKit({ csp: false, middleware: false }),
    {},
  );
  assert.strictEqual(noCspMiddlewares.length, 1);
  assert.strictEqual(noCspMiddlewares[0].order, 'pre');
  assert.match(String(noCspMiddlewares[0].entrypoint), /middleware\/utc\.js$/);
  const noCspLoaded = noCsp.vite.plugins[1].load('\0virtual:astro-kit/csp');
  assert.doesNotMatch(noCspLoaded, /astro:env\/server/);
  assert.match(noCspLoaded, /export const cspEnabled = false;/);
});

test('assertUtcTimezone accepts UTC and Etc/UTC and throws for non-UTC zones', () => {
  assert.doesNotThrow(() => assertUtcTimezone('UTC'));
  assert.doesNotThrow(() => assertUtcTimezone('Etc/UTC'));
  assert.throws(() => assertUtcTimezone('America/Chicago'), /requires the server timezone to be UTC/);
  assert.throws(() => assertUtcTimezone('Europe/London'), /requires the server timezone to be UTC/);
});
