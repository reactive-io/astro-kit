import { sequence } from 'astro:middleware';

import kitActionHandler from './action.js';
import kitEndpointHandler from './endpoint.js';

export const onRequest = sequence(
  kitActionHandler,
  kitEndpointHandler,
);
