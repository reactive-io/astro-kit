import { AWS_REGION, AWS_S3_DEFAULT_BUCKET_NAME } from 'astro:env/server';
import { sequence } from 'astro:middleware';

import createSecurityCspHandler from '@kit/middleware/security-csp';
import kitModuleHandler from '@kit/middleware/module';
import kitActionHandler from '@kit/middleware/action';
import kitEndpointHandler from '@kit/middleware/endpoint';
import kitThemeHandler from '@kit/middleware/theme';

import sessionHandler from './session';
import adminHandler from './admin';

const kitSecurityCspHandler = createSecurityCspHandler({
  connectSrc: [`https://${AWS_S3_DEFAULT_BUCKET_NAME}.s3.${AWS_REGION}.amazonaws.com`],
  imgSrc: [
    `https://${AWS_S3_DEFAULT_BUCKET_NAME}.s3.${AWS_REGION}.amazonaws.com`,
    'https://*.googleusercontent.com',
  ],
});

export const onRequest = sequence(
  kitSecurityCspHandler,
  kitModuleHandler,
  sessionHandler,
  adminHandler,
  kitActionHandler,
  kitEndpointHandler,
  kitThemeHandler,
);
