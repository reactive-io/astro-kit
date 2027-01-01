import test from 'node:test';
import assert from 'node:assert';

import createSecurityCspHandler, { buildS3Origins } from './security-csp.js';

test('createSecurityCspHandler applies strict production headers by default', async () => {
  const handler = createSecurityCspHandler({ isDev: false });
  const response = await handler({}, async () => new Response('ok'));

  assert.strictEqual(response.headers.get('X-Content-Type-Options'), 'nosniff');
  assert.strictEqual(response.headers.get('X-Frame-Options'), 'DENY');
  assert.strictEqual(response.headers.get('Referrer-Policy'), 'strict-origin-when-cross-origin');
  assert.strictEqual(response.headers.get('Permissions-Policy'), 'camera=(), microphone=(), geolocation=()');
  assert.strictEqual(response.headers.get('Cache-Control'), 'no-store');

  const csp = response.headers.get('Content-Security-Policy');
  assert.ok(csp);
  assert.strictEqual(response.headers.get('Content-Security-Policy-Report-Only'), null);
  assert.match(csp, /script-src 'self'(;|$)/);
  assert.doesNotMatch(csp, /script-src[^;]*'unsafe-inline'/);
  assert.match(csp, /style-src 'self'(;|$)/);
  assert.doesNotMatch(csp, /style-src[^;]*'unsafe-inline'/);
  assert.match(csp, /frame-src 'none'/);
  assert.match(csp, /worker-src 'none'/);
  assert.doesNotMatch(csp, /\bblob:/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /object-src 'none'/);
  assert.doesNotMatch(csp, /\bws:/);
});

test('createSecurityCspHandler relaxes script-src, style-src, and connect-src in dev mode', async () => {
  const handler = createSecurityCspHandler({ isDev: true });
  const response = await handler({}, async () => new Response('ok'));
  const csp = response.headers.get('Content-Security-Policy');

  assert.match(csp, /script-src 'self' 'unsafe-inline'/);
  assert.match(csp, /style-src 'self' 'unsafe-inline'/);
  assert.match(csp, /connect-src 'self' ws: wss:/);
  assert.match(csp, /worker-src 'self' blob:/);
});

test('createSecurityCspHandler supports custom origins and reportOnly mode', async () => {
  const handler = createSecurityCspHandler({
    isDev: false,
    reportOnly: true,
    connectSrc: ['https://*.s3.amazonaws.com'],
    imgSrc: ['https:'],
    frameSrc: ['https://frames.example.com'],
    workerSrc: ['\'self\''],
  });
  const response = await handler({}, async () => new Response('ok'));

  assert.strictEqual(response.headers.get('Content-Security-Policy'), null);
  const csp = response.headers.get('Content-Security-Policy-Report-Only');
  assert.match(csp, /connect-src 'self' https:\/\/\*\.s3\.amazonaws\.com/);
  assert.match(csp, /img-src 'self' data: https:/);
  assert.match(csp, /frame-src https:\/\/frames\.example\.com/);
  assert.match(csp, /worker-src 'self'/);
});

test('createSecurityCspHandler sets headers on immutable redirect responses', async () => {
  const handler = createSecurityCspHandler({ isDev: false });
  const response = await handler({}, async () => Response.redirect('https://example.com/login', 302));

  assert.strictEqual(response.status, 302);
  assert.strictEqual(response.headers.get('Location'), 'https://example.com/login');
  assert.strictEqual(response.headers.get('X-Content-Type-Options'), 'nosniff');
  assert.strictEqual(response.headers.get('X-Frame-Options'), 'DENY');
  assert.strictEqual(response.headers.get('Cache-Control'), 'no-store');
  assert.ok(response.headers.get('Content-Security-Policy'));
});

test('createSecurityCspHandler respects unauthenticated, prerendered, and explicit Cache-Control', async () => {
  const handler = createSecurityCspHandler({ isDev: false });

  const publicRes = await handler({ locals: { module: { authenticated: false } } }, async () => new Response('ok'));
  assert.strictEqual(publicRes.headers.get('Cache-Control'), null);

  const prerenderedRes = await handler({ isPrerendered: true }, async () => new Response('ok'));
  assert.strictEqual(prerenderedRes.headers.get('Cache-Control'), null);

  const customRes = await handler({}, async () => new Response('ok', { headers: { 'Cache-Control': 'private, max-age=60' } }));
  assert.strictEqual(customRes.headers.get('Cache-Control'), 'private, max-age=60');
});

test('buildS3Origins builds deduplicated default and extra bucket origins', () => {
  assert.deepStrictEqual(buildS3Origins(), []);
  assert.deepStrictEqual(
    buildS3Origins({ defaultBucket: 'main-bucket', region: 'us-east-1' }),
    ['https://main-bucket.s3.us-east-1.amazonaws.com'],
  );
  assert.deepStrictEqual(
    buildS3Origins({
      defaultBucket: 'main-bucket',
      extraBuckets: [
        'main-bucket',
        'assets-bucket',
        { bucket: 'west-bucket', region: 'us-west-2' },
        { bucket: 'empty-region' },
      ],
      region: 'us-east-1',
    }),
    [
      'https://main-bucket.s3.us-east-1.amazonaws.com',
      'https://assets-bucket.s3.us-east-1.amazonaws.com',
      'https://west-bucket.s3.us-west-2.amazonaws.com',
      'https://empty-region.s3.us-east-1.amazonaws.com',
    ],
  );
  assert.deepStrictEqual(
    buildS3Origins({ extraBuckets: [{ bucket: 'west-bucket', region: 'us-west-2' }] }),
    ['https://west-bucket.s3.us-west-2.amazonaws.com'],
  );
});
