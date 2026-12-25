import test from 'node:test';
import assert from 'node:assert';

import { htmlKey, byteSize } from './utilities.js';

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
