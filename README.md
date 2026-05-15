# Astro Kit: Basics

## Project Structure

Inside this Astro Kit project, you'll see the following folders and files:

```text
├── app/ <- Your App code lives here
│   ├── actions/
│   │   └── examples.js
│   ├── assets/
│   │   └── images/
│   │   └── sass/
│   ├── components/
│   │   └── layout/
│   ├── layouts/
│   │   └── Layout.astro
│   └── pages/
│       └── index.astro
├── kit/ <- Astro Kit code lives here
├── web/
|   └── vendor/ <- Any non packagable JS lives here
│   └── favicon.svg
├── astro.config.js <- Astro configurations
└── package.json

```

Astro looks for `.astro` or `.md` files in the `app/pages/` directory. Each page is exposed as a route based on its file name.

There's nothing special about `app/components/`, but that's where we like to put any Astro/React/Vue/Svelte/Preact components.

Any static assets, like images, can be placed in the `web/` directory.

## Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `npm install`             | Installs dependencies                            |
| `npm run dev`             | Starts local dev server at `localhost:4321`      |
| `npm run build`           | Build your production site to `./dist/`          |
| `npm run preview`         | Preview your build locally, before deploying     |
| `npm run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `npm run astro -- --help` | Get help using the Astro CLI                     |

## Generating The Astro Key

You must run `npx astro create-key` to generate a new security key for Astro to work. Then, ensure the key is saved as the envrionmental variable `ASTRO_KEY`.

## Setting the Envrionmental Variables

Create the following `.env` files:

```bash
.env
.env.development
.env.production
```

In the `.env` file, set all your common configurations. In your `.env.development` and `.env.production` files, set all your envrionmental specifuc configuraitons, such as:

```bash
AWS_COGNITO_DOMAIN=""
AWS_COGNITO_USER_POOL_ID=""
AWS_COGNITO_CLIENT_ID=""
AWS_COGNITO_REDIRECT_URI=""
AWS_COGNITO_LOGOUT_URI=""

AWS_DYNAMODB_SESSION_TABLE_NAME=""
AWS_DYNAMODB_SESSION_COOKIE_NAME=""

AWS_S3_DEFAULT_BUCKET_NAME=""
```

## Setting Primary Color
You can open `kit/assets/scss/light.scss` and set the Primary Color for the template by updating the following SASS variables:

```scss
$primary-item-color: $orange-400;
$primary-link-color: $orange-500;
$primary-link-hover-color: $orange-300;
```

## VS Code Debugger Setup

To get this application running in Development Mode in VS Code, setup the following debugger configuration:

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
        "AWS_PROFILE": "<AWS_PROFILE>",
      }
    }
  ]
}
```

## Want to learn more?

Feel free to check [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).