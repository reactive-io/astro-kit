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
