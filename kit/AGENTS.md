# Astro Kit — Agent Guide (Building Apps)

Instructions for AI coding agents building pages, actions, endpoints, and components in an Astro app powered by `astro-kit`.

For complete component props, defaults, slots, and export signatures, read [`README.md`](./README.md) in this directory.

## Core Principles

1. **Server-first Astro SSR + Bootstrap 6 + Light DOM Web Components.** Do not install or introduce React/Preact/Vue/Svelte for standard forms, tables, dialogs, menus, or CRUD pages—use `astro-kit` components.
2. **Use public `astro-kit/*` exports only.** Never reach into private internals (`utilities.js`, `*-core.js`, `layout/body/*`).
3. **Never write raw `fetch()` for same-origin requests or inline `<script>` / `onclick=` / `style=` attributes.** Strict production CSP blocks inline scripts and styles (`script-src 'self'`, `style-src 'self'`).
4. **Never render untrusted HTML with `set:html`.** Use `<Markdown text={...} />` for user-authored Markdown (`html: false`, safe protocol filtering).

## Pages, Layouts & Authentication

- **Layouts:** Wrap authenticated pages in `@app/layouts/Authenticated.astro` and public pages in `@app/layouts/Unauthenticated.astro`.
- **Auth is default-on.** `sessionHandler` verifies Cognito JWTs and redirects unauthenticated users to `/login`.
- **Opting out of auth:** Export `export const authenticated = false;` at the top of a page or endpoint.
- **`Astro.locals` available on authenticated requests:**
  - `Astro.locals.cognito` (`{ idToken, accessToken, claims }`)
  - `Astro.locals.timezone` (user `zoneinfo` claim or `APP_DEFAULT_TIMEZONE`)
  - `Astro.locals.theme` (`'light' | 'dark' | 'auto'`, set by `kitThemeHandler`; defaults to `'auto'` following OS preference)
  - `Astro.locals.module` (exported metadata of the matched route module)
- **Auto-injected routes:** Do not recreate `/health`, `/authorize`, `/logout`, or `/` unless you intentionally want to override them.

## Forms & Server Actions

- Define actions using `defineAction` from `astro-kit/astro/actions` (NOT directly from `astro:actions`) so `_p` encrypted `props` are automatically decrypted and verified into `context.props`.
- Validate inputs with `z` and `zx` from `astro-kit/astro/schema`.
- **Trusted vs untrusted data:**
  - Pass trusted IDs/context (e.g. `recordId`, `ownerId`) via `<Form props={{ recordId }} />` — encrypted and session-bound in `_p`, available as `context.props`.
  - Use `<Form input={{ ... }} />` only for plain editable hidden values.
- **Action return feedback:**
  - Return `{ toast: { icon?, head?, body? } }` when using `success-toast`.
  - Return `{ alert: { type?, icon?, name?, text?, body? } }` when displaying `<Alert action-result={result} />` or `<AlertBox action-result={result} />`.
- **Form submission modes:**
  - Standard page form: `<Form action={actions.thing.save} props={{ id }}>` with `<FormInput*>` and `<FormButtonSubmit />`.
  - Single-button action: use `<ButtonAction action={actions.thing.delete} confirm="Delete?" ... />`.
  - Partial refresh on success: `success-partial`, `success-partial-target`, `success-partial-parent`, `success-partial-position` (`insert`, `replace`, `before`, `prepend`, `append`, `after`, `text`).

```astro
---
import { actions } from 'astro-kit/astro/actions';
import { Form, FormInputField, FormButtonSubmit } from 'astro-kit/components';
---
<Form action={actions.profile.update} props={{ userId: user.sub }} success-toast>
  <FormInputField name="given_name" label="First Name" value={user.given_name} required />
  <FormButtonSubmit text="Save" />
</Form>
```

## Passing Encrypted Props to Partials / Endpoints

- When linking or fetching a partial/endpoint/dialog that needs trusted server-side parameters, pass `props={{ ... }}` on `<ButtonRemote>` (or build the URL server-side with `toSecureUrl(Astro, '/path', { props })`).
- Inside the receiving partial/endpoint page, read them with:
  ```js
  import secureProps from 'astro-kit/astro/secureProps';
  const props = await secureProps(Astro, { required: true });
  ```
- Note: `secureProps` requires an active session cookie and `ASTRO_KEY` (`process.env.ASTRO_KEY` or `.env`).

## Client-Side Scripting (`<script>`)

Import browser helpers from `astro-kit/astro/client`:

```js
import { navigate, request, callbacks, partial, toggleTheme, logout } from 'astro-kit/astro/client';
```

- **`request(url, init)`** — Always use for same-origin API/endpoint calls. Enforces same-origin, automatically attaches `x-astro-csrf-token` on non-`GET`/`HEAD`/`OPTIONS` requests, and serializes plain objects as JSON.
- **`navigate(url, { reload, allowExternal })`** — Safe navigation wrapper around Astro View Transitions.
- **`partial(html, targetEl, position)`** — Sanitizes HTML (allows inert `<template>` and strictly validated same-origin Astro module scripts), updates the DOM, and dispatches `astro-kit:partial` (tooltips sync automatically).
- **`toggleTheme()` / `setTheme('light' | 'dark' | 'auto')` / `getTheme()` / `getThemeSetting()`** — Live theme switching with `bs-theme` cookie persistence (no reload needed). Use `.kit-theme-light` / `.kit-theme-dark` CSS classes for theme-specific SVGs/assets so `'auto'` mode updates automatically.
- **`logout(url = '/logout')`** — Posts to the logout endpoint with the CSRF token, validates the returned `logoutUrl`, redirects via `window.location.assign()`, and returns the `Response`.
- **`callbacks.add(name, fn, route?)`:**
  - **Page-specific callbacks:** omit `route` (defaults to current route pattern), e.g. `callbacks.add('refresh_list', async ({ partial }) => { ... })`.
  - **Shared component callbacks** (like `UserMenu.astro`): pass `'*'` as route and namespace as `'ComponentName.action'`, e.g. `callbacks.add('UserMenu.logout', () => logout(), '*')`.

## Endpoints

- Use `response`, `responseJSON`, `responseCode` from `astro-kit/astro/endpoints`.
- `endpointHandler` automatically enforces `x-astro-csrf-token` on all `POST`/`PUT`/`PATCH`/`DELETE` endpoints unless the endpoint exports `export const authenticated = false;`.

## File Uploads & S3

- Use `<FileUploadButton>` / `<FileUploadForm>` for browser-direct presigned S3 POST uploads (do not proxy file uploads through Astro routes).
- Use `<FileItem>`, `<FileItemList>`, and `<FileImage>` for signed preview/download/delete flows.
- The default S3 bucket (`AWS_S3_DEFAULT_BUCKET_NAME`) is automatically added to CSP `connectSrc` and `imgSrc`. To allow additional S3 buckets or origins, configure `s3Buckets` / `csp` on `astroKit()` in `astro.config.mjs`:
  ```js
  astroKit({
    s3Buckets: ['extra-bucket', { bucket: 'west-bucket', region: 'us-west-2' }],
    csp: { imgSrc: ['https://*.googleusercontent.com'] },
  })
  ```

## Common Pitfalls

- **Never put `FormInputListField` / `FormInputListSelect` outside `<FormInputList>`.**
- **Leave `astro-kit` middleware to `astroKit()`.** `utc`, `security-csp`, `theme`, and `module` run automatically as `pre` middleware, and `action` and `endpoint` run as `post` middleware—`app/middleware/index.js` only holds app-specific auth/RBAC handlers (`sessionHandler`, `adminHandler`).
- **Keep custom element `<script>` tags Light DOM** with `connectedCallback()` + `AbortController` + `disconnectedCallback()` (no `constructor()` DOM work).
- **Use `astro-kit/constants/USTimeZones`**, `USStates`, and `Conditions` instead of duplicating lookup tables.
- **Verification:** Always run `npm run lint && npm run build` (and `npm test` if present) before finishing changes.
