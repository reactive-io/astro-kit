// kit/utils/path.js
import {
  joinPaths,
  prependForwardSlash,
  removeTrailingForwardSlash,
} from '@astrojs/internal-helpers/path';

const clean = path => removeTrailingForwardSlash(prependForwardSlash(path)) || '/';

export function createBuildPath(base = '', params = {}) {
  let resolvedBase = base;

  for (const [key, val = ''] of Object.entries(params)) {
    resolvedBase = resolvedBase
      .replaceAll(`[[...${key}]]`, val)
      .replaceAll(`[...${key}]`, val)
      .replaceAll(`[${key}]`, val);
  }

  return function buildPath(...segments) {
    const extra = [resolvedBase, ...segments]
      .filter(s => s !== undefined && s !== null && s !== false && s !== '')
      .map(String);

    return clean(joinPaths('/', ...extra));
  };
}

export function isPathActive(current, target) {
  const norm = p => p.replace(/\/+$/, '') || '/';
  const curr = norm(current);
  const href = norm(target);
  return curr === href || curr.startsWith(`${href}/`);
}
