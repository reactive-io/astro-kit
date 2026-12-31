import { navigate as astroNavigate } from 'astro:transitions/client';

import { isSafeUrl, getAstroConfig, callbacks, request } from './client-core.js';

export { isSafeUrl, getAstroConfig, callbacks, request };

export function navigate(url = window.location.href, { reload = false, allowExternal = false } = {}) {
  const target = url instanceof Location ? url.href : url;

  if (!isSafeUrl(target, { allowExternal })) {
    throw new Error(`Blocked unsafe navigation URL: ${target}`);
  }

  if (reload || allowExternal) {
    window.location.assign(target);
  }
  else {
    return astroNavigate(target);
  }
}
