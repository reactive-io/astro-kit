import { sequence } from 'astro:middleware';
import {
  cspEnabled,
  cspOptions,
  defaultS3Bucket,
  awsRegion,
  extraS3Buckets,
} from 'virtual:astro-kit/csp';

import { assertUtcTimezone } from './utc-core.js';
import createSecurityCspHandler, { buildS3Origins } from './security-csp.js';
import kitThemeHandler from './theme.js';
import kitModuleHandler from './module.js';

assertUtcTimezone();

const handlers = [];

if (cspEnabled) {
  const s3Origins = buildS3Origins({
    defaultBucket: defaultS3Bucket,
    extraBuckets: extraS3Buckets,
    region: awsRegion,
  });

  handlers.push(createSecurityCspHandler({
    ...cspOptions,
    connectSrc: [...new Set([...s3Origins, ...(cspOptions.connectSrc ?? [])])],
    imgSrc: [...new Set([...s3Origins, ...(cspOptions.imgSrc ?? [])])],
  }));
}

handlers.push(kitThemeHandler, kitModuleHandler);

export const onRequest = sequence(...handlers);
