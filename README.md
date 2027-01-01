# Astro Kit

Astro Kit is an Astro Component Interface Toolkit, based on [Bootstrap](https://getbootstrap.com/) and powered by [AWS](https://aws.amazon.com/).

## Repository Structure

This single repository hosts three things together:

```text
├── kit/                <- 1. The `astro-kit` npm package & Astro integration
├── template/           <- 2. Clean starter template for new apps (no examples/)
├── app/                <- 3. Live examples / kitchen-sink playground
├── web/                <- Static assets for the examples playground
├── astro.config.mjs    <- Playground Astro configuration
└── package.json        <- Root `astro-kit` package (`"files": ["kit/**/*"]`)
```

Consumers installing `astro-kit` only receive `kit/` (never `app/` or `template/`).

## Installing / Creating a New Project

### Create a new app from the starter template

```bash
npm create astro@latest -- --template reactive-io/astro-kit/template
```

### Install `astro-kit` into an existing Astro project

```bash
npm install github:reactive-io/astro-kit#main
```

For pinned releases, replace `#main` with a git tag such as `#v1.0.0`.

## Commands (Playground & Library Development)

All commands are run from the root of the repository:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `npm install`             | Installs dependencies                            |
| `npm run dev`             | Starts local playground at `localhost:4321`      |
| `npm run build`           | Build playground site to `./dist/`               |
| `npm run preview`         | Preview playground build locally                 |
| `npm run lint`            | Run ESLint across `kit/`, `app/`, and `template/`|
| `npm run test`            | Run unit tests under `kit/`                      |
| `npm run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `npm run astro -- --help` | Get help using the Astro CLI                     |

## Generating The Astro Key

Run `npx astro create-key` to generate a new security key, then save it as the `ASTRO_KEY` environment variable.

## Setting Environment Variables

Create the following `.env` files for the playground (see `template/.env.example` for the full template):

```bash
.env
.env.development
.env.production
```

```bash
APP_NAME=""
APP_DEFAULT_TIMEZONE=""

AWS_REGION=""

AWS_COGNITO_DOMAIN=""
AWS_COGNITO_USER_POOL_ID=""
AWS_COGNITO_CLIENT_ID=""
AWS_COGNITO_CLIENT_SECRET=""
AWS_COGNITO_REDIRECT_URI=""
AWS_COGNITO_LOGOUT_URI=""

AWS_DYNAMODB_SESSION_TABLE_NAME=""

AWS_S3_DEFAULT_BUCKET_NAME=""
```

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
