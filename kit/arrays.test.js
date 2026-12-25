import test from 'node:test';
import assert from 'node:assert';

import { zipMap, zipObject, zipArray, zipQuery, pivotArray } from './arrays.js';

test('zipMap', () => {
  assert.deepStrictEqual(zipMap(['a', 'b', 'c'], [1, 2, 3]), new Map([['a', 1], ['b', 2], ['c', 3]]));
  assert.deepStrictEqual(zipMap(['a', 'a', 'b'], [1, 2, 3]), new Map([['a', 2], ['b', 3]]));
  assert.deepStrictEqual(zipMap(['a', 'b'], [1]), new Map([['a', 1], ['b', undefined]]));
  assert.deepStrictEqual(zipMap(['a'], [1, 2]), new Map([['a', 1]]));
  assert.deepStrictEqual(zipMap(['a']), new Map([['a', undefined]]));
  assert.deepStrictEqual(zipMap(), new Map());
});

test('zipObject', () => {
  assert.deepStrictEqual(zipObject(['a', 'b', 'c'], [1, 2, 3]), { a: 1, b: 2, c: 3 });
  assert.deepStrictEqual(zipObject(['a', 'a', 'b'], [1, 2, 3]), { a: 2, b: 3 });
  assert.deepStrictEqual(zipObject(['a', 'b'], [1]), { a: 1, b: undefined });
  assert.deepStrictEqual(zipObject(['a'], [1, 2]), { a: 1 });
  assert.deepStrictEqual(zipObject(['a']), { a: undefined });
  assert.deepStrictEqual(zipObject(), {});
});

test('zipArray', () => {
  assert.deepStrictEqual(zipArray(['a', 'b', 'c'], [1, 2, 3]), [['a', 1], ['b', 2], ['c', 3]]);
  assert.deepStrictEqual(zipArray(['a', 'a', 'b'], [1, 2, 3]), [['a', 1], ['a', 2], ['b', 3]]);
  assert.deepStrictEqual(zipArray(['a', 'b'], [1]), [['a', 1], ['b', undefined]]);
  assert.deepStrictEqual(zipArray(['a'], [1, 2]), [['a', 1]]);
  assert.deepStrictEqual(zipArray(['a']), [['a', undefined]]);
  assert.deepStrictEqual(zipArray(), []);
});

test('zipQuery', () => {
  assert.deepStrictEqual(
    zipQuery(['a', 'b', 'c'], ['eq', 'lt', 'gt'], [1, 2, 3]),
    { a: { eq: 1 }, b: { lt: 2 }, c: { gt: 3 } },
  );
  assert.deepStrictEqual(
    zipQuery(['age', 'age'], ['gt', 'lt'], [18, 65]),
    { age: { gt: 18, lt: 65 } },
  );
  assert.deepStrictEqual(
    zipQuery(['__proto__', 'constructor', 'prototype', 'a', 'b', 'c'], ['eq', 'eq', 'eq', '__proto__', 'constructor', 'prototype'], [1, 2, 3, 4, 5, 6]),
    {},
  );
  assert.deepStrictEqual(
    zipQuery(['toString'], ['eq'], ['value']),
    { toString: { eq: 'value' } },
  );
  assert.deepStrictEqual(
    zipQuery(['a', 'b'], ['eq'], [1]),
    { a: { eq: 1 } },
  );
  assert.deepStrictEqual(zipQuery(['a'], ['eq']), { a: { eq: undefined } });
  assert.deepStrictEqual(zipQuery(['a']), {});
  assert.deepStrictEqual(zipQuery(), {});
});

test('pivotArray', () => {
  assert.deepStrictEqual(
    pivotArray(['a', 'b', 'c'], [1, 2, 3], ['x', 'y', 'z']),
    [['a', 1, 'x'], ['b', 2, 'y'], ['c', 3, 'z']],
  );
  assert.deepStrictEqual(pivotArray(['a', 'b']), [['a'], ['b']]);
  assert.deepStrictEqual(pivotArray(), []);
  assert.deepStrictEqual(pivotArray(null, ['x']), []);
  assert.deepStrictEqual(pivotArray(undefined, ['x']), []);
  assert.deepStrictEqual(
    pivotArray(['a', 'b'], undefined, [1]),
    [['a', undefined, 1], ['b', undefined, undefined]],
  );
});
