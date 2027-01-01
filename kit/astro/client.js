import { navigate as astroNavigate } from 'astro:transitions/client';

import {
  uuid,
  isSafeUrl,
  getAstroConfig,
  callbacks,
  request,
  partial,
  getThemeSetting,
  getTheme,
  setTheme,
  toggleTheme,
  logout,
} from './client-core.js';

export {
  uuid,
  isSafeUrl,
  getAstroConfig,
  callbacks,
  request,
  partial,
  getThemeSetting,
  getTheme,
  setTheme,
  toggleTheme,
  logout,
};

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
