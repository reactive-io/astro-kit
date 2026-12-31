import test from 'node:test';
import assert from 'node:assert';

import * as time from './time.js';

test('parse and convertLocalToUTC handle date-only, datetime-local, UTC ISO, and offset strings', () => {
  assert.strictEqual(time.convertLocalToUTC('2026-07-01', 'US/Central'), '2026-07-01T05:00:00Z');
  assert.strictEqual(time.convertLocalToUTC('2026-07-01T12:00', 'US/Central'), '2026-07-01T17:00:00Z');
  assert.strictEqual(time.toString(time.parse('2026-07-01T17:00:00Z', 'US/Central')), '2026-07-01T17:00:00Z');
  assert.strictEqual(time.parse('2026-07-01T17:00:00Z', 'US/Central').toISOString(), '2026-07-01T12:00:00.000-05:00');
  assert.strictEqual(time.parse('2026-07-01T12:00:00-05:00', 'UTC').toISOString(), '2026-07-01T17:00:00.000+00:00');
  assert.strictEqual(time.parseLocal('2026-07-01T12:00', 'US/Central', 'US/Eastern').toISOString(), '2026-07-01T13:00:00.000-04:00');
});

test('convertLocalToUTC handles DST spring-forward and fall-back transitions accurately', () => {
  // US/Central spring-forward: 2026-03-08 02:00 CST -> 03:00 CDT
  assert.strictEqual(time.convertLocalToUTC('2026-03-08T01:30', 'US/Central'), '2026-03-08T07:30:00Z');
  assert.strictEqual(time.convertLocalToUTC('2026-03-08T03:30', 'US/Central'), '2026-03-08T08:30:00Z');

  // US/Central fall-back: 2026-11-01 02:00 CDT -> 01:00 CST
  assert.strictEqual(time.convertLocalToUTC('2026-11-01T00:30', 'US/Central'), '2026-11-01T05:30:00Z');
  assert.strictEqual(time.convertLocalToUTC('2026-11-01T02:30', 'US/Central'), '2026-11-01T08:30:00Z');
});

test('convertLocalDateAndTimeToUTC, convertUTCToLocal, and convertUTCToLocalDateAndTime', () => {
  assert.strictEqual(time.convertLocalDateAndTimeToUTC('2026-07-01', '12:00', 'US/Central'), '2026-07-01T17:00:00Z');
  assert.strictEqual(time.convertUTCToLocal('2026-07-01T17:00:00Z', 'US/Central'), '2026-07-01T12:00');
  assert.deepStrictEqual(time.convertUTCToLocalDateAndTime('2026-07-01T17:00:00Z', 'US/Central'), ['2026-07-01', '12:00']);
});

test('fromUnix and toUnix handle epoch 0, TZDate, plain Date, and ISO strings', () => {
  const epoch = time.fromUnix(0);
  assert.strictEqual(epoch.toISOString(), '1970-01-01T00:00:00.000+00:00');
  assert.strictEqual(time.toUnix(epoch), 0);

  const central = time.fromUnix(1782925200, 'US/Central');
  assert.strictEqual(central.toISOString(), '2026-07-01T12:00:00.000-05:00');
  assert.strictEqual(time.toUnix(central), 1782925200);
  assert.strictEqual(time.toUnix(new Date('2026-07-01T17:00:00Z')), 1782925200);
  assert.strictEqual(time.toUnix('2026-07-01T17:00:00Z'), 1782925200);
});

test('format works with plain Date, TZDate, ISO string, presets, and custom patterns', () => {
  const plainDate = new Date('2026-07-01T17:00:00Z');
  const tzDate = time.fromUnix(1782925200, 'US/Central');
  const iso = '2026-07-01T17:00:00Z';

  assert.strictEqual(time.format(plainDate, 'utc'), '2026-07-01T17:00:00Z');
  assert.strictEqual(time.format(plainDate, 'zonetime', 'US/Central'), '07/01/2026 12:00:00 PM -05:00');
  assert.strictEqual(time.format(tzDate, 'zonetime'), '07/01/2026 12:00:00 PM -05:00');
  assert.strictEqual(time.format(tzDate, 'zonetime', 'US/Eastern'), '07/01/2026 01:00:00 PM -04:00');
  assert.strictEqual(time.format(iso, 'date', 'US/Central'), '07/01/2026');
  assert.strictEqual(time.format(iso, 'datetime-local', 'US/Central'), '2026-07-01T12:00');
  assert.strictEqual(time.format(iso, 'unix', 'UTC'), '1782925200');
  assert.strictEqual(time.format(iso, 'yyyy-MM-dd HH:mm', 'US/Central'), '2026-07-01 12:00');
});

test('null and undefined inputs return undefined without throwing', () => {
  for (const empty of [null, undefined]) {
    assert.strictEqual(time.format(empty), undefined);
    assert.strictEqual(time.format(empty, 'utc'), undefined);
    assert.strictEqual(time.format(empty, 'date'), undefined);
    assert.strictEqual(time.parse(empty), undefined);
    assert.strictEqual(time.parseLocal(empty, 'US/Central'), undefined);
    assert.strictEqual(time.parseLocalDateAndTime(empty, '12:00', 'US/Central'), undefined);
    assert.strictEqual(time.parseLocalDateAndTime('2026-07-01', empty, 'US/Central'), undefined);
    assert.strictEqual(time.toString(empty), undefined);
    assert.strictEqual(time.toLocalString(empty), undefined);
    assert.strictEqual(time.toLocalDateAndTimeString(empty), undefined);
    assert.strictEqual(time.convertLocalToUTC(empty, 'US/Central'), undefined);
    assert.strictEqual(time.convertUTCToLocal(empty, 'US/Central'), undefined);
    assert.strictEqual(time.convertUTCToLocalDateAndTime(empty, 'US/Central'), undefined);
    assert.strictEqual(time.toUnix(empty), undefined);
    assert.strictEqual(time.fromUnix(empty), undefined);
  }
});
