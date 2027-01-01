import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import astroKit from 'astro-kit';

const ASTRO_SESSION_TTL = 60 * 60 * 12; // 12 hours

// https://astro.build/config
export default defineConfig({
  site: 'https://example.com',
  output: 'server',
  srcDir: './app',
  publicDir: './web',
  trailingSlash: 'never',
  adapter: node({
    mode: 'standalone',
  }),
  integrations: [
    astroKit({
      sessionTtl: ASTRO_SESSION_TTL,
      csp: {
        imgSrc: ['https://*.googleusercontent.com'],
      },
    }),
  ],
});
