export function zipMap(keys = [], vals) {
  return keys.reduce((memo, key, idx) => (memo.set(key, vals[idx])), new Map());
};

export function zipObject(keys = [], vals) {
  return Object.fromEntries(zipMap(keys, vals));
}

export function zipArray(keys = [], vals) {
  return Array.from(zipMap(keys, vals));
}

export function zipQuery(keys = [], conds, vals) {
  return keys.reduce((memo, key, idx) => {
    memo[key] = { ...memo[key], ...{ [conds[idx]]: vals[idx] } };
    return memo;
  }, {});
}

export function pivotArray() {
  const arrs = Array.from(arguments);
  const head = arrs[0] || [];
  const tail = arrs.slice(1);

  return head.map((item, idx) => [item, ...tail.map(arr => arr[idx])]);
}

import test from 'node:test';
import assert from 'node:assert';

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
