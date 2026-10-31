import { defineConfig, envField } from 'astro/config';
import node from '@astrojs/node';

// https://astro.build/config
export default defineConfig({
  vite: {
    resolve: {
      alias: {
        '@kit': '/kit',
      },
    },
  },
  site: 'https://example.com',
  output: 'server',
  srcDir: './app',
  publicDir: './web',
  trailingSlash: 'never',
  // For a Server-Side-Rendered application, prefetch requires HTTP Caching to be configured.
  // For dynamic applications with private data, this is both complicated and unneccessary.
  // Learn more by reading: https://docs.astro.build/en/guides/prefetch/#recommendations
  prefetch: false,
  // Use persistent storage for data that needs to be shared between requests.
  // This makes it so user data is not lost in between authenticated sessions.
  session: false,
  adapter: node({
    mode: 'standalone',
  }),
  integrations: [],
  env: {
    schema: {
      APP_NAME: envField.string({ context: 'server', access: 'public' }),
      APP_DEFAULT_TIMEZONE: envField.string({ context: 'server', access: 'public' }),

      AWS_COGNITO_DOMAIN: envField.string({ context: 'server', access: 'public' }),
      AWS_COGNITO_USER_POOL_ID: envField.string({ context: 'server', access: 'public' }),
      AWS_COGNITO_CLIENT_ID: envField.string({ context: 'server', access: 'public' }),
      AWS_COGNITO_CLIENT_SECRET: envField.string({ context: 'server', access: 'secret' }),
      AWS_COGNITO_REDIRECT_URI: envField.string({ context: 'server', access: 'public' }),
      AWS_COGNITO_LOGOUT_URI: envField.string({ context: 'server', access: 'public' }),

      AWS_DYNAMODB_SESSION_TABLE_NAME: envField.string({ context: 'server', access: 'public' }),
      AWS_DYNAMODB_SESSION_COOKIE_NAME: envField.string({ context: 'server', access: 'public' }),

      AWS_S3_DEFAULT_BUCKET_NAME: envField.string({ context: 'server', access: 'public' }),
    },
  },
});
