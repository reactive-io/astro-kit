# Astro Kit Starter App

## Project Structure

Inside this Astro Kit project, you'll see the following folders and files:

```text
├── app/                <- Your app code lives here
│   ├── actions/
│   │   ├── index.js
│   │   └── profile.js
│   ├── assets/
│   │   ├── images/
│   │   └── scss/
│   ├── components/
│   │   └── layout/
│   ├── layouts/
│   │   ├── Authenticated.astro
│   │   └── Unauthenticated.astro
│   ├── middleware/
│   │   ├── admin.js
│   │   ├── index.js
│   │   └── session.js
│   └── pages/
│       └── home.astro
├── web/                <- Static assets (favicon, robots.txt, images)
├── astro.config.mjs    <- Astro configuration (uses `astroKit()` integration)
├── .env.example        <- Required environment variable template
└── package.json
```

Astro looks for `.astro`, `.js`, or `.md` files in the `app/pages/` directory. Each page is exposed as a route based on its file name.

## Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `npm install`             | Installs dependencies                            |
| `npm run dev`             | Starts local dev server at `localhost:4321`      |
| `npm run build`           | Build your production site to `./dist/`          |
| `npm run preview`         | Preview your build locally, before deploying     |
| `npm run lint`            | Run ESLint across the repository                 |
| `npm run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `npm run astro -- --help` | Get help using the Astro CLI                     |

## Generating The Astro Key

Run `npx astro create-key` to generate a security key, then save it as the `ASTRO_KEY` environment variable.

## Setting Environment Variables

Copy `.env.example` into your environment files:

```bash
cp .env.example .env.development
cp .env.example .env.production
```

You can also create a shared `.env` file for common values. See `.env.example` for the full list of variables expected by `astro-kit`.

## VS Code Debugger Setup

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Development",
      "type": "node-terminal",
      "request": "launch",
      "command": "./node_modules/.bin/astro dev",
      "env": {
        "TZ": "UTC",
        "ASTRO_KEY": "<run `npx astro create-key` and use that value>",
        "AWS_REGION": "<AWS_REGION>",
        "AWS_PROFILE": "<AWS_PROFILE>"
      }
    }
  ]
}
```
