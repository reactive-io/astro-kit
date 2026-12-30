import { defineConfig, envField } from 'astro/config';
import node from '@astrojs/node';
import { sessionConfig } from './kit/astro/session-config.js';

const ASTRO_SESSION_TTL = 60 * 60 * 12; // 12 hours

// https://astro.build/config
export default defineConfig({
  vite: {
    resolve: {
      alias: {
        '@kit': '/kit',
      },
    },
    build: {
      assetsInlineLimit: 0,
    },
  },
  site: 'https://example.com',
  output: 'server',
  srcDir: './app',
  publicDir: './web',
  trailingSlash: 'never',
  build: {
    inlineStylesheets: 'never',
  },
  // For a Server-Side-Rendered application, prefetch requires HTTP Caching to be configured.
  // For dynamic applications with private data, this is both complicated and unneccessary.
  // Learn more by reading: https://docs.astro.build/en/guides/prefetch/#recommendations
  prefetch: false,
  session: sessionConfig({ ttl: ASTRO_SESSION_TTL }),
  adapter: node({
    mode: 'standalone',
  }),
  integrations: [],
  env: {
    schema: {
      APP_NAME: envField.string({ context: 'server', access: 'public' }),
      APP_DEFAULT_TIMEZONE: envField.string({ context: 'server', access: 'public' }),

      AWS_REGION: envField.string({ context: 'server', access: 'public' }),

      AWS_COGNITO_DOMAIN: envField.string({ context: 'server', access: 'public' }),
      AWS_COGNITO_USER_POOL_ID: envField.string({ context: 'server', access: 'public' }),
      AWS_COGNITO_CLIENT_ID: envField.string({ context: 'server', access: 'public' }),
      AWS_COGNITO_CLIENT_SECRET: envField.string({ context: 'server', access: 'secret' }),
      AWS_COGNITO_REDIRECT_URI: envField.string({ context: 'server', access: 'public' }),
      AWS_COGNITO_LOGOUT_URI: envField.string({ context: 'server', access: 'public' }),

      AWS_DYNAMODB_SESSION_TABLE_NAME: envField.string({ context: 'server', access: 'public' }),

      AWS_S3_DEFAULT_BUCKET_NAME: envField.string({ context: 'server', access: 'public' }),
    },
  },
});
