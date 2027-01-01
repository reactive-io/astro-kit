import { assertUtcTimezone } from './utc-core.js';

assertUtcTimezone();

export const onRequest = (_, next) => next();
