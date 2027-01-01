# Astro Kit

An Astro 7 SSR component, auth, and AWS toolkit built on [Bootstrap 6](https://getbootstrap.com/), Light DOM Web Components, and AWS (Cognito, DynamoDB, S3).

## Key Features

- **Server-First Architecture** — 60 Astro components enhanced with lightweight, Light DOM Web Components (no React/SPA hydration overhead).
- **Hardened by Default** — Strict Content Security Policy (`script-src 'self'`), CSRF enforcement (`x-astro-csrf-token`) on actions and mutating endpoints, `Cache-Control: no-store` on authenticated responses, encrypted session-bound `_p` `secureProps`, and DOM-scrubbed HTML partials.
- **AWS-Powered Auth & Storage** — Cognito Authorization Code + PKCE login, fixed-TTL DynamoDB session storage, and presigned S3 upload/preview/download/delete helpers.
- **Native Package & Starter Template** — Install as a single `astro-kit` dependency with an `astroKit()` integration that auto-wires `env.schema`, DynamoDB sessions, virtual route metadata, and core plumbing routes.

## Quick Start

### Create a new app from the starter template

```bash
npm create astro@latest my-app -- --template reactive-io/astro-kit/template
```

### Add `astro-kit` to an existing Astro project

1. Install the package from GitHub (or pin a tag such as `#v1.0.0`):

   ```bash
   npm install github:reactive-io/astro-kit#main
   ```

2. Enable the `astroKit()` integration in `astro.config.mjs`:

   ```js
   import { defineConfig } from 'astro/config';
   import node from '@astrojs/node';
   import astroKit from 'astro-kit';

   export default defineConfig({
     output: 'server',
     adapter: node({ mode: 'standalone' }),
     integrations: [astroKit()],
   });
   ```

3. Import the base stylesheet in your SCSS entry file:

   ```scss
   @use "astro-kit/scss";
   ```

4. Import components via barrel or direct paths:

   ```astro
   ---
   import { Grid, Card, Button } from 'astro-kit/components';
   // or direct:
   import Grid from 'astro-kit/components/Grid.astro';
   ---
   ```

### Upgrading `astro-kit`

```bash
npm install github:reactive-io/astro-kit#main
```

## Integration Options (`astroKit(options)`)

| Option | Default | Description |
| :-- | :-- | :-- |
| `name` | host `package.json` `name` | App slug used for session cookie name and message AAD (strips leading `@scope/`). |
| `cookieName` | `${name}-session` | Override the session cookie name. |
| `session` | `true` | Configure DynamoDB session storage (replaces `@astrojs/node` default `fs-lite`). Set `false` to disable. |
| `sessionTtl` | `43200` (12h) | Fixed session TTL in seconds from login. |
| `inlineStylesheets` | `'never'` | Astro `build.inlineStylesheets` setting (kept `'never'` for strict CSP). Set `false` to skip overriding. |
| `cognito` | `true` | Register `AWS_COGNITO_*` env fields and inject Cognito auth routes. |
| `s3` | `true` | Register `AWS_S3_DEFAULT_BUCKET_NAME` env field and allow it in CSP `connectSrc` / `imgSrc`. |
| `s3Buckets` | `[]` | Extra S3 buckets to allow in CSP `connectSrc` / `imgSrc` (`'bucket'` or `{ bucket, region }`). |
| `dynamodbSession` | `true` | Register `AWS_DYNAMODB_SESSION_TABLE_NAME` env field. |
| `envSchema` | `true` | Automatically populate Astro `env.schema`. Set `false` to manage manually. |
| `routes` | `true` | Auto-inject `/health`, `/authorize`, `/logout`, `/`. Pass `false` or `{ health: false, ... }` to customize. |
| `middleware` | `true` | Auto-wire `pre` (`utc`, `security-csp`, `theme`, `module`) and `post` (`action`, `endpoint`) middleware. Set `false` to wire manually (UTC check remains active). |
| `csp` | `{}` | Options passed to `createSecurityCspHandler(...)` (merged with S3 bucket origins). Set `false` to disable. |

### Auto-Injected Routes

| Route | Method(s) | Auth | Description |
| :-- | :-- | :-- | :-- |
| `/health` | `GET`, `HEAD` | Public | Lightweight `200 OK` liveness check (`Cache-Control: no-store`). |
| `/authorize` | `GET` | Public | Cognito OAuth2/PKCE callback handler; establishes session and redirects to `/`. |
| `/logout` | `POST` | CSRF-protected | Deletes session and returns `{ logoutUrl }` JSON for Cognito logout. |
| `/` | `GET` | Public | Fast cookie check redirecting to `/home` or `/login`. |

Any host page matching the same route path automatically overrides the injected route.

## Environment Variables

Generate `ASTRO_KEY` with `npx astro create-key`. See [`template/.env.example`](./template/.env.example) for the complete `.env` file.

| Variable | Access | Required When |
| :-- | :-- | :-- |
| `ASTRO_KEY` | secret | Always (encrypts Astro Server Islands, `secureProps`, action `_p` payloads, and auth state cookies) |
| `APP_DEFAULT_TIMEZONE` | public | Optional (defaults to `'US/Eastern'`; fallback timezone for `sessionHandler`) |
| `AWS_REGION` | public | Optional (defaults to `'us-east-1'`) |
| `AWS_PROFILE` | public | Optional (defaults to `undefined`; passed to AWS SDK clients when set) |
| `AWS_COGNITO_DOMAIN` | public | `cognito: true` |
| `AWS_COGNITO_USER_POOL_ID` | public | `cognito: true` |
| `AWS_COGNITO_CLIENT_ID` | public | `cognito: true` |
| `AWS_COGNITO_CLIENT_SECRET` | secret | `cognito: true` |
| `AWS_COGNITO_REDIRECT_URI` | public | `cognito: true` |
| `AWS_COGNITO_LOGOUT_URI` | public | `cognito: true` |
| `AWS_DYNAMODB_SESSION_TABLE_NAME` | public | `dynamodbSession: true` |
| `AWS_S3_DEFAULT_BUCKET_NAME` | public | `s3: true` |

## Component Overview

See the **[full Component & API Reference (`kit/README.md`)](./kit/README.md)** for every prop, default value, slot, and example.

| Category | Components |
| :-- | :-- |
| **Layout** (`astro-kit/components/layout`) | `Html`, `Head`, `Body`, `Header`, `HeaderLink`, `HeaderProgress`, `Main`, `Sidenav`, `Tabnav`, `Footer`, `FooterLink` |
| **Structure & Navigation** | `Grid`, `Card`, `Heading`, `Wrapper`, `Link`, `Breadcrumbs` |
| **Forms & Inputs** | `Form`, `FormButtonSubmit`, `FormButtonReset`, `FormInputField`, `FormInputSelect`, `FormInputTextarea`, `FormInputCheckbox`, `FormInputList`, `FormInputListField`, `FormInputListSelect` |
| **Buttons & Menus** | `Button`, `ButtonGroup`, `ButtonLink`, `ButtonRedirect`, `ButtonAction`, `ButtonCallback`, `ButtonRemote`, `MenuButton`, `MenuToggle`, `MenuItemLink`, `MenuItemCallback`, `MenuItemHeading`, `MenuItemDivider` |
| **Dialogs & Feedback** | `Dialog`, `DialogButtonOpen`, `DialogButton`, `DialogButtonClose`, `Alert`, `AlertBox`, `Status`, `Badge`, `Icon`, `Loader`, `Asterisk`, `Avatar`, `Markdown` |
| **Data & Pagination** | `Table`, `TableData`, `LoadMore` |
| **Files & S3** | `FileUploadButton`, `FileUploadForm`, `FileItem`, `FileItemList`, `FileImage` |

## Package Exports Overview

| Subpath | Purpose |
| :-- | :-- |
| `astro-kit` / `astro-kit/integration` | `astroKit()` Astro integration |
| `astro-kit/astro/client` | Browser helpers (`navigate`, `request`, `partial`, `callbacks`, `getAstroConfig`, `isSafeUrl`, `uuid`) |
| `astro-kit/astro/actions` | Server action wrapper (`defineAction`, `getActionName`, `getActionData`, `getActionResult`) |
| `astro-kit/astro/schema` | Zod (`z`) and Astro Kit extensions (`zx`) |
| `astro-kit/astro/secureProps` | Encrypted, AAD-bound props & URLs (`secureProps`, `toSecureUrl`, `toActionProps`, `fromActionProps`) |
| `astro-kit/astro/session` | Cognito + Astro session lifecycle helpers |
| `astro-kit/astro/endpoints` | Endpoint response helpers (`response`, `responseJSON`, `responseCode`) |
| `astro-kit/astro/message` | Encrypted flash message redirect helpers |
| `astro-kit/middleware/*` | `security-csp`, `theme`, `module`, `action`, `endpoint` |
| `astro-kit/aws/*` | `cognito`, `dynamodb`, `dynamodb-session-driver`, `s3` |
| `astro-kit/{arrays,crypto,markdown,time}` | Core server utilities |
| `astro-kit/constants/*` | `Conditions`, `USStates`, `USTimeZones` |
| `astro-kit/scss` | Bootstrap 6 theme & Astro Kit base styles |

## Documentation

- **[Component & API Reference](./kit/README.md)** — Complete props, defaults, slots, and JavaScript API docs (also shipped in `node_modules/astro-kit/kit/README.md`).
- **[AI Agent Guide (`kit/AGENTS.md`)](./kit/AGENTS.md)** — Conventions and patterns for AI agents building apps with `astro-kit`.
- **[Contributing Guide (`CONTRIBUTING.md`)](./CONTRIBUTING.md)** — Architecture invariants, Web Component conventions, testing, and release workflow for developing `astro-kit` itself.

## License

[MIT-0](./kit/LICENSE)
