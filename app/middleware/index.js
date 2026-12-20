import { sequence } from 'astro:middleware';

import kitActionHandler from '@kit/middleware/action';
import kitThemeHandler from '@kit/middleware/theme';

import moduleHandler from './module';
import sessionHandler from './session';
import adminHandler from './admin';

export const onRequest = sequence(
  moduleHandler,
  sessionHandler,
  adminHandler,
  kitActionHandler,
  kitThemeHandler,
);
