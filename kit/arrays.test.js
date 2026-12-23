import test from 'node:test';
import assert from 'node:assert';

import { zipMap, zipObject, zipArray, zipQuery, pivotArray } from './arrays.js';

test('zipMap', () => {
  const actual = zipMap(['a', 'b', 'c'], [1, 2, 3]);
  const expected = new Map([['a', 1], ['b', 2], ['c', 3]]);
  assert.deepStrictEqual(actual, expected);
});

test('zipObject', () => {
  const actual = zipObject(['a', 'b', 'c'], [1, 2, 3]);
  const expected = { a: 1, b: 2, c: 3 };
  assert.deepStrictEqual(actual, expected);
});

test('zipArray', () => {
  const actual = zipArray(['a', 'b', 'c'], [1, 2, 3]);
  const expected = [['a', 1], ['b', 2], ['c', 3]];
  assert.deepStrictEqual(actual, expected);
});

test('zipQuery', () => {
  const actual = zipQuery(['a', 'b', 'c'], ['eq', 'lt', 'gt'], [1, 2, 3]);
  const expected = { a: { eq: 1 }, b: { lt: 2 }, c: { gt: 3 } };
  assert.deepStrictEqual(actual, expected);
});

test('pivotArray', () => {
  const actual = pivotArray(['a', 'b', 'c'], [1, 2, 3], ['x', 'y', 'z']);
  const expected = [['a', 1, 'x'], ['b', 2, 'y'], ['c', 3, 'z']];
  assert.deepStrictEqual(actual, expected);
});
