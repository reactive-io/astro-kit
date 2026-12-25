const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function zipMap(keys = [], vals = []) {
  return keys.reduce((memo, key, idx) => memo.set(key, vals[idx]), new Map());
}

export function zipObject(keys = [], vals = []) {
  return Object.fromEntries(zipMap(keys, vals));
}

export function zipArray(keys = [], vals = []) {
  return keys.map((key, idx) => [key, vals[idx]]);
}

export function zipQuery(keys = [], conds = [], vals = []) {
  return keys.reduce((memo, key, idx) => {
    const cond = conds[idx];
    if (cond == null || UNSAFE_KEYS.has(key) || UNSAFE_KEYS.has(cond)) return memo;
    const existing = Object.hasOwn(memo, key) ? memo[key] : undefined;
    memo[key] = { ...existing, [cond]: vals[idx] };
    return memo;
  }, {});
}

export function pivotArray(...arrs) {
  const [head = [], ...tail] = arrs;
  return (head ?? []).map((item, idx) => [item, ...tail.map(arr => arr?.[idx])]);
}
