# Astro Kit Starter App

A clean Astro 7 SSR starter app powered by [`astro-kit`](https://github.com/reactive-io/astro-kit) (Bootstrap 6 + Light DOM Web Components + AWS Cognito/DynamoDB/S3).

## Project Structure

```text
├── app/                <- Your app code
│   ├── actions/        <- Server actions (index.js, profile.js)
│   ├── assets/         <- App images & SCSS (application.scss)
│   ├── components/     <- App-specific layout/branding components
│   ├── layouts/        <- Authenticated.astro & Unauthenticated.astro
│   ├── middleware/     <- index.js (CSP & sequence), session.js, admin.js
│   └── pages/          <- Routes (.astro / .js)
├── web/                <- Static files (favicon.svg, robots.txt)
├── AGENTS.md           <- Guidance entrypoint for AI coding agents
├── astro.config.mjs    <- Astro config using astroKit() integration
├── .env.example        <- Required environment variables
└── package.json
```

Core plumbing routes (`/health`, `/authorize`, `/logout`, `/`) are injected automatically by `astroKit()`. Creating a matching file in `app/pages/` overrides any injected route.

## Commands

| Command | Action |
| :-- | :-- |
| `npm install` | Install dependencies |
| `npm run dev` | Start local dev server at `localhost:4321` |
| `npm run build` | Build production server to `./dist/` |
| `npm start` | Start production server (`TZ=UTC`) |
| `npm run preview` | Preview production build locally |
| `npm run lint` | Run ESLint |

## Upgrading `astro-kit`

```bash
npm install github:reactive-io/astro-kit#main
```

All `astro-kit` components, middleware, AWS helpers, styles, and injected routes update in `node_modules/astro-kit/`. Your `app/` files are never overwritten.

## Documentation

- **Full Component & API Reference:** `node_modules/astro-kit/kit/README.md` (or [on GitHub](https://github.com/reactive-io/astro-kit/blob/main/kit/README.md))
- **AI Agent Guide:** `node_modules/astro-kit/kit/AGENTS.md` (referenced from [`AGENTS.md`](./AGENTS.md))

## Environment Setup

1. Generate an Astro encryption key (used by Astro Server Islands, `secureProps`, action `_p` payloads, and auth state cookies):

   ```bash
   npx astro create-key
   ```

2. Copy `.env.example` to `.env.development` / `.env.production` (and optionally `.env` for shared values) and fill in `ASTRO_KEY` and your AWS Cognito / DynamoDB / S3 settings. (`APP_DEFAULT_TIMEZONE` defaults to `'US/Eastern'`, `AWS_REGION` to `'us-east-1'`, `AWS_PROFILE` is optional, and `TZ=UTC` is enforced automatically.)

## VS Code Debugger Setup

Since `npm run dev` preloads `.env.development` and `.env` directly into Node (`--env-file-if-exists`), you don't need to duplicate environment variables in `launch.json`:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Development",
      "type": "node-terminal",
      "request": "launch",
      "command": "npm run dev"
    }
  ]
}
```
