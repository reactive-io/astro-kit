import test from 'node:test';
import assert from 'node:assert';

import { zx } from './schema.js';

test('zx.uuid defaults to valid v4 UUID and validates custom errors', () => {
  const schema = zx.uuid();
  const generated = schema.parse(undefined);
  assert.match(generated, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  assert.strictEqual(schema.parse(generated), generated);

  const invalid = schema.safeParse('not-a-uuid');
  assert.strictEqual(invalid.success, false);
  assert.strictEqual(invalid.error.issues[0].message, 'Valid UUID is required');

  const custom = zx.uuid({ version: 'v4' }).safeParse('not-a-uuid');
  assert.strictEqual(custom.success, false);
  assert.strictEqual(custom.error.issues[0].message, 'Valid UUID is required');

  const customMsg = zx.uuid({ error: 'Custom UUID error' }).safeParse('bad');
  assert.strictEqual(customMsg.success, false);
  assert.strictEqual(customMsg.error.issues[0].message, 'Custom UUID error');
});

test('zx date/time helpers validate formats and default timestamp', () => {
  const ts = zx.timestamp().parse(undefined);
  assert.strictEqual(zx.timestamp().safeParse(ts).success, true);
  assert.strictEqual(zx.datetime().safeParse('2026-07-01T17:00:00Z').success, true);
  assert.strictEqual(zx.datetime().safeParse('2026-07-01').success, false);
  assert.strictEqual(zx.localtime().safeParse('2026-07-01T12:00:00').success, true);
  assert.strictEqual(zx.localtime().safeParse('not-a-datetime').success, false);
  assert.strictEqual(zx.dateonly().safeParse('2026-07-01').success, true);
  assert.strictEqual(zx.dateonly().safeParse('07/01/2026').success, false);
  assert.strictEqual(zx.timeonly().safeParse('12:30:00').success, true);
  assert.strictEqual(zx.timeonly().safeParse('25:00:00').success, false);
});

test('zx.zipcode and zx.phone preserve custom error messages', () => {
  const zip = zx.zipcode({ error: 'Valid Zip Code is required' });
  assert.strictEqual(zip.parse('78701'), '78701');
  assert.strictEqual(zip.safeParse('123').error.issues[0].message, 'Valid Zip Code is required');
  assert.strictEqual(zip.safeParse(undefined).error.issues[0].message, 'Valid Zip Code is required');

  const defaultPhone = zx.phone();
  assert.strictEqual(defaultPhone.parse('+1234567890'), '+1234567890');
  assert.strictEqual(defaultPhone.safeParse('512-555-1234').error.issues[0].message, 'Valid phone number with country code (e.g. +1234567890) is required');

  const phone = zx.phone({ error: 'Bad phone' });
  assert.strictEqual(phone.parse('+442071838750'), '+442071838750');
  assert.strictEqual(phone.safeParse('5125551234').error.issues[0].message, 'Bad phone');
  assert.strictEqual(phone.safeParse(undefined).error.issues[0].message, 'Bad phone');
});

test('zx.checkbox handles boolean and string values accurately', () => {
  const optional = zx.checkbox();
  for (const truthy of ['on', 'true', '1', true]) {
    assert.strictEqual(optional.parse(truthy), true);
  }
  for (const falsy of [undefined, '', 'false', '0', 'off', false]) {
    assert.strictEqual(optional.parse(falsy), false);
  }

  const required = zx.checkbox({ error: 'Must agree' });
  assert.strictEqual(required.parse('on'), true);
  for (const falsy of [undefined, 'false', false]) {
    const res = required.safeParse(falsy);
    assert.strictEqual(res.success, false);
    assert.strictEqual(res.error.issues[0].message, 'Must agree');
  }
});

test('zx.file validates presence, non-empty, inclusive maxSize, and MIME types', () => {
  const schema = zx.file({ error: 'File required', maxSize: 1, types: ['image/png'] });

  assert.strictEqual(schema.safeParse(undefined).error.issues[0].message, 'File required');
  assert.strictEqual(schema.safeParse(new File([], 'empty.png', { type: 'image/png' })).error.issues[0].message, 'File required');

  const exactMax = new File([new Uint8Array(1024 * 1024)], 'exact.png', { type: 'image/png' });
  assert.strictEqual(schema.safeParse(exactMax).success, true);

  const overMax = new File([new Uint8Array(1024 * 1024 + 1)], 'big.png', { type: 'image/png' });
  assert.strictEqual(schema.safeParse(overMax).success, false);

  const badType = new File([new Uint8Array(10)], 'doc.pdf', { type: 'application/pdf' });
  assert.strictEqual(schema.safeParse(badType).error.issues[0].message, 'Only image/png files are allowed');

  const optional = zx.file({ types: ['image/png'] });
  assert.strictEqual(optional.safeParse(new File([], '', { type: '' })).success, true);
});
