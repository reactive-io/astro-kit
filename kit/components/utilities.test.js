import test from 'node:test';
import assert from 'node:assert';

import { htmlKey, byteSize, createBuildPath, isPathActive, callbacks } from './utilities.js';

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
