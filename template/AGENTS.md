# Agent Guide

This app is built with **Astro 7 SSR** and **`astro-kit`** (Bootstrap 6 + Light DOM Web Components + AWS Cognito/DynamoDB/S3).

## Required Reading (Ships with `astro-kit`)

Before writing or modifying pages, forms, actions, endpoints, or client scripts, read:

- **`node_modules/astro-kit/kit/AGENTS.md`** — App-building rules, auth, actions, `secureProps`, `request()`/`navigate()`/`partial()`, `callbacks`, CSP, and pitfalls.
- **`node_modules/astro-kit/kit/README.md`** — Complete prop, default, slot, and export reference for all 60 components and JS APIs.

## Local App Structure

- `app/pages/` — Routes (`.astro` pages and `.js` endpoints; auth is default-on unless `export const authenticated = false;`).
- `app/actions/` — Astro server actions built with `defineAction` from `astro-kit/astro/actions` and registered in `app/actions/index.js`.
- `app/layouts/` — `Authenticated.astro` and `Unauthenticated.astro`.
- `app/components/layout/` — App branding, navigation logos, and `UserMenu.astro`.
- `app/middleware/` — `index.js` (middleware sequence & CSP config), `session.js`, `admin.js`.
- `app/assets/scss/application.scss` — Imports `@use "astro-kit/scss";` plus app-specific styles.

## Commands

- Lint: `npm run lint`
- Build: `npm run build`
- Dev: `npm run dev`
- Upgrade `astro-kit`: `npm install github:reactive-io/astro-kit#main`
