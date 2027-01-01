import { existsSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { envField } from 'astro/config';

import { SESSION_DEFAULT_TTL, sessionConfig } from './session-config.js';
import { assertUtcTimezone } from '../middleware/utc-core.js';

const VIRTUAL_PAGES_ID = 'virtual:astro-kit/pages';
const RESOLVED_VIRTUAL_PAGES_ID = `\0${VIRTUAL_PAGES_ID}`;

const VIRTUAL_CSP_ID = 'virtual:astro-kit/csp';
const RESOLVED_VIRTUAL_CSP_ID = `\0${VIRTUAL_CSP_ID}`;

const PAGE_EXTENSIONS = ['.astro', '.js', '.ts', '.md', '.mdx'];

const DEFAULT_ROUTES = {
  health: {
    pattern: '/health',
    entrypoint: new URL('../routes/health.js', import.meta.url),
    moduleId: 'astro-kit/routes/health.js',
    name: 'health',
    requiresCognito: false,
  },
  authorize: {
    pattern: '/authorize',
    entrypoint: new URL('../routes/authorize.js', import.meta.url),
    moduleId: 'astro-kit/routes/authorize.js',
    name: 'authorize',
    requiresCognito: true,
  },
  logout: {
    pattern: '/logout',
    entrypoint: new URL('../routes/logout.js', import.meta.url),
    moduleId: 'astro-kit/routes/logout.js',
    name: 'logout',
    requiresCognito: true,
  },
  index: {
    pattern: '/',
    entrypoint: new URL('../routes/index.js', import.meta.url),
    moduleId: 'astro-kit/routes/index.js',
    name: 'index',
    requiresCognito: true,
  },
};

function readAppName(rootUrl) {
  if (!rootUrl) return undefined;
  try {
    const pkgPath = fileURLToPath(new URL('package.json', rootUrl));
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
    if (typeof pkg.name === 'string' && pkg.name.trim()) {
      return pkg.name.trim().replace(/^@[^/]+\//, '');
    }
  }
  catch {
    return undefined;
  }
  return undefined;
}

function resolvePagesDir(rootUrl, srcDirUrl) {
  if (!rootUrl || !srcDirUrl) return '/src/pages';
  const rootPath = fileURLToPath(rootUrl);
  const pagesPath = fileURLToPath(new URL('pages', srcDirUrl));
  const rel = relative(rootPath, pagesPath).split(sep).join('/').replace(/^\/+|\/+$/g, '');
  return rel ? `/${rel}` : '/pages';
}

function hostHasRoute(srcDirUrl, name) {
  if (!srcDirUrl) return false;
  const pagesPath = fileURLToPath(new URL('pages', srcDirUrl));
  for (const ext of PAGE_EXTENSIONS) {
    if (existsSync(join(pagesPath, `${name}${ext}`))) return true;
    if (name !== 'index' && existsSync(join(pagesPath, name, `index${ext}`))) return true;
  }
  return false;
}

function buildEnvSchema({ cognito, dynamodbSession, s3 }) {
  const schema = {
    APP_DEFAULT_TIMEZONE: envField.string({ context: 'server', access: 'public', default: 'US/Eastern' }),
    AWS_REGION: envField.string({ context: 'server', access: 'public', default: 'us-east-1' }),
    AWS_PROFILE: envField.string({ context: 'server', access: 'public', optional: true }),
  };

  if (cognito) {
    schema.AWS_COGNITO_DOMAIN = envField.string({ context: 'server', access: 'public' });
    schema.AWS_COGNITO_USER_POOL_ID = envField.string({ context: 'server', access: 'public' });
    schema.AWS_COGNITO_CLIENT_ID = envField.string({ context: 'server', access: 'public' });
    schema.AWS_COGNITO_CLIENT_SECRET = envField.string({ context: 'server', access: 'secret' });
    schema.AWS_COGNITO_REDIRECT_URI = envField.string({ context: 'server', access: 'public' });
    schema.AWS_COGNITO_LOGOUT_URI = envField.string({ context: 'server', access: 'public' });
  }

  if (dynamodbSession) {
    schema.AWS_DYNAMODB_SESSION_TABLE_NAME = envField.string({ context: 'server', access: 'public' });
  }

  if (s3) {
    schema.AWS_S3_DEFAULT_BUCKET_NAME = envField.string({ context: 'server', access: 'public' });
  }

  return schema;
}

function createPagesVirtualPlugin(pagesDir, injectedRoutes) {
  const globs = [
    `${pagesDir}/**/*.{astro,js,ts,md,mdx}`,
    `!${pagesDir}/**/_*`,
    `!${pagesDir}/**/_*/**`,
  ];

  return {
    name: 'astro-kit:pages',
    resolveId(id) {
      if (id === VIRTUAL_PAGES_ID) return RESOLVED_VIRTUAL_PAGES_ID;
      return undefined;
    },
    load(id) {
      if (id === RESOLVED_VIRTUAL_PAGES_ID) {
        const imports = injectedRoutes.map(
          (route, idx) => `import * as __injected_${idx} from ${JSON.stringify(route.entrypoint)};`,
        );
        const entries = injectedRoutes.map(
          (route, idx) => `  ${JSON.stringify(route.pattern)}: __injected_${idx},`,
        );
        const injectedMap = entries.length > 0
          ? `export const injectedPages = {\n${entries.join('\n')}\n};`
          : 'export const injectedPages = {};';

        return [
          ...imports,
          `export const pagesDir = ${JSON.stringify(pagesDir)};`,
          `export const pages = import.meta.glob(${JSON.stringify(globs)}, { eager: true });`,
          injectedMap,
        ].join('\n');
      }
      return undefined;
    },
  };
}

function createCspVirtualPlugin({ csp, s3, s3Buckets }) {
  return {
    name: 'astro-kit:csp',
    resolveId(id) {
      if (id === VIRTUAL_CSP_ID) return RESOLVED_VIRTUAL_CSP_ID;
      return undefined;
    },
    load(id) {
      if (id === RESOLVED_VIRTUAL_CSP_ID) {
        if (csp === false) {
          return [
            'export const cspEnabled = false;',
            'export const cspOptions = {};',
            'export const defaultS3Bucket = undefined;',
            'export const awsRegion = undefined;',
            'export const extraS3Buckets = [];',
          ].join('\n');
        }

        const envImports = [];
        const needDefaultBucket = Boolean(s3);
        const needRegion = Boolean(s3) || s3Buckets.length > 0;
        if (needRegion) envImports.push('AWS_REGION');
        if (needDefaultBucket) envImports.push('AWS_S3_DEFAULT_BUCKET_NAME');

        const lines = [];
        if (envImports.length > 0) {
          lines.push(`import { ${envImports.join(', ')} } from 'astro:env/server';`);
        }
        lines.push(
          'export const cspEnabled = true;',
          `export const cspOptions = ${JSON.stringify(csp && typeof csp === 'object' ? csp : {})};`,
          `export const defaultS3Bucket = ${needDefaultBucket ? 'AWS_S3_DEFAULT_BUCKET_NAME' : 'undefined'};`,
          `export const awsRegion = ${needRegion ? 'AWS_REGION' : 'undefined'};`,
          `export const extraS3Buckets = ${JSON.stringify(s3Buckets)};`,
        );
        return lines.join('\n');
      }
      return undefined;
    },
  };
}

export default function astroKit({
  name,
  cookieName,
  session = true,
  sessionTtl = SESSION_DEFAULT_TTL,
  inlineStylesheets = 'never',
  cognito = true,
  s3 = true,
  s3Buckets = [],
  dynamodbSession = true,
  envSchema = true,
  routes = true,
  middleware = true,
  csp = {},
} = {}) {
  return {
    name: 'astro-kit',
    hooks: {
      'astro:config:setup'({ config, updateConfig, injectRoute, addMiddleware }) {
        assertUtcTimezone();

        if (middleware !== false) {
          addMiddleware?.({
            order: 'pre',
            entrypoint: new URL('../middleware/pre.js', import.meta.url),
          });
          addMiddleware?.({
            order: 'post',
            entrypoint: new URL('../middleware/post.js', import.meta.url),
          });
        }
        else {
          addMiddleware?.({
            order: 'pre',
            entrypoint: new URL('../middleware/utc.js', import.meta.url),
          });
        }

        const appName = name ?? readAppName(config.root) ?? 'astro-kit';
        const resolvedCookieName = cookieName ?? `${appName}-session`;
        const pagesDir = resolvePagesDir(config.root, config.srcDir);

        const injectedRoutes = [];
        for (const [key, route] of Object.entries(DEFAULT_ROUTES)) {
          let enabled;
          if (routes === false) {
            enabled = false;
          }
          else if (typeof routes === 'object' && routes !== null && key in routes) {
            enabled = Boolean(routes[key]);
          }
          else {
            enabled = !route.requiresCognito || cognito;
          }

          if (!enabled || hostHasRoute(config.srcDir, route.name)) continue;

          injectRoute?.({
            pattern: route.pattern,
            entrypoint: route.entrypoint,
            prerender: false,
          });
          injectedRoutes.push({
            pattern: route.pattern,
            entrypoint: route.moduleId,
          });
        }

        const nextConfig = {
          vite: {
            optimizeDeps: {
              exclude: ['astro-kit', 'astro-kit/astro/client'],
            },
            ssr: {
              noExternal: ['astro-kit'],
            },
            build: {
              assetsInlineLimit: 0,
            },
            define: {
              __ASTRO_KIT_APP_NAME__: JSON.stringify(appName),
              __ASTRO_KIT_SESSION_COOKIE_NAME__: JSON.stringify(resolvedCookieName),
            },
            plugins: [
              createPagesVirtualPlugin(pagesDir, injectedRoutes),
              createCspVirtualPlugin({ csp, s3, s3Buckets }),
            ],
          },
        };

        if (inlineStylesheets) {
          nextConfig.build = { inlineStylesheets };
        }

        if (config.prefetch === undefined) {
          nextConfig.prefetch = false;
        }

        const driverEntrypoint = config.session?.driver?.entrypoint;
        const isDefaultNodeSession = driverEntrypoint === 'unstorage/drivers/fs-lite';
        if (session !== false && (!driverEntrypoint || isDefaultNodeSession)) {
          nextConfig.session = sessionConfig({
            ttl: sessionTtl,
            cookieName: resolvedCookieName,
          });
        }

        if (envSchema !== false) {
          nextConfig.env = {
            schema: buildEnvSchema({ cognito, dynamodbSession, s3 }),
          };
        }

        updateConfig(nextConfig);
      },
    },
  };
}
