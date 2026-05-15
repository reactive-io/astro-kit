import { sequence } from 'astro:middleware';

import actionHandler from './action';

import moduleHandler from './module';
import sessionHandler from './session';
import adminHandler from './admin';

export const onRequest = sequence(
  moduleHandler,
  sessionHandler,
  adminHandler,
  actionHandler,
);
