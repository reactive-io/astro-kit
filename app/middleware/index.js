import { sequence } from 'astro:middleware';

import sessionHandler from './session';
import adminHandler from './admin';

export const onRequest = sequence(
  sessionHandler,
  adminHandler,
);
