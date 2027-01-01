# Astro Kit — Component & API Reference

Complete reference for all public components, exports, middleware, and utilities shipped in the `astro-kit` package.

> Building an app with an AI coding agent? Point it at [`AGENTS.md`](./AGENTS.md) alongside this file.

## Table of Contents

- [Importing Components](#importing-components)
- [Layout Components](#layout-components)
- [Structure & Navigation](#structure--navigation)
- [Forms & Inputs](#forms--inputs)
- [Buttons & Menus](#buttons--menus)
- [Dialogs & Feedback](#dialogs--feedback)
- [Data & Pagination](#data--pagination)
- [Files & S3](#files--s3)
- [Astro Helpers (`astro-kit/astro/*`)](#astro-helpers-astro-kitastro)
- [Middleware (`astro-kit/middleware/*`)](#middleware-astro-kitmiddleware)
- [AWS Helpers (`astro-kit/aws/*`)](#aws-helpers-astro-kitaws)
- [Core Utilities & Constants](#core-utilities--constants)
- [Styles (`astro-kit/scss`)](#styles-astro-kitscss)

## Importing Components

Both barrel and direct subpath imports are supported:

```astro
---
// Barrel imports (convenient)
import { Grid, Card, Form, FormInputField, FormButtonSubmit } from 'astro-kit/components';
import { Html, Head, Body, Header, Main, Footer } from 'astro-kit/components/layout';

// Direct imports (leaner build graph)
import Grid from 'astro-kit/components/Grid.astro';
import Html from 'astro-kit/components/layout/Html.astro';
---
```

Most components use **Light DOM Web Components** (`<kit-*>`) that automatically initialize when rendered on the server or inserted via `partial()`.

---

## Layout Components

Import from `astro-kit/components/layout` or `astro-kit/components/layout/<Name>.astro`.

### `Html`
Root `<!doctype html>` wrapper (`<html class="h-100">`). Renders `data-bs-theme` only when `theme` is `'light'` or `'dark'`; omits it for `'auto'` so Bootstrap 6 follows OS preference natively.
- **Props:** `theme` (`'light' | 'dark' | 'auto'`)
- **Slots:** `default`

### `Head`
Standard `<head>` with viewport, favicon, Astro `<ClientRouter />`, route meta (`astro-route`), and optional config meta (`astro-config` containing `csrfToken`).
- **Props:** `title`, `config` (object serialized into `<meta name="astro-config">`)
- **Slots:** `default`

### `Body`
Page `<body>` that wires up global dialogs (`<kit-layout-dialog>`), toasts (`<kit-layout-toast>`), and tooltips (automatically synced on `astro:page-load` and `astro-kit:partial`).
- **Slots:** `default`

### `Header`
Top navigation bar with progress bar and responsive nav links.
- **Props:** `topnav` (default `[]`) — array of `[name, href, icon]` or `[name, href, icon, reload]` tuples
- **Slots:** `start` (logo), `end` (user menu)

### `HeaderLink`
Individual nav link used inside `Header`. Swaps outline/filled Bootstrap icons on hover/active.
- **Props:** `name`, `icon`, `href`, `reload`

### `HeaderProgress`
Persistent top loading bar driven by Astro view transition events (`astro:before-preparation` → `astro:page-load`). Used automatically inside `Header`, or placed directly on unauthenticated layouts.

### `Main`
Primary content container supporting optional `sidenav` or `tabnav`.
- **Props:** `sidenav`, `tabnav`
- **Slots:** `default`

### `Sidenav`
Vertical side navigation rendered inside `Main`.
- **Props:** `sidenav` — `{ base: string, paths: Array<[label, path, icon?, reload?]> }`

### `Tabnav`
Horizontal tab navigation rendered inside `Main`. Resolves route params via `Astro.params`.
- **Props:** `tabnav` — `{ base: string, paths: Array<[label, path, icon?, reload?]> }`

### `Footer`
Page footer with start/center/end regions and optional bottom navigation links.
- **Props:** `bottomnav` (default `[]`) — array of `[name, href]` or `[name, href, { target?, reload? }]` tuples
- **Slots:** `start`, `default`, `end`

### `FooterLink`
Individual nav link used inside `Footer`. Uses a subtle hover color fade without a background box.
- **Props:** `name`, `href`, `target`, `reload`

---

## Structure & Navigation

### `Grid`
Bootstrap 6 grid `<div>` passing all props to `class:list` (e.g. `<Grid row>`, `<Grid col-4>`, `<Grid col-md-6 mb-3>`).
- **Slots:** `default`

### `Card`
Bootstrap card container.
- **Props:** `title`, `center` (boolean), `shadow` (boolean)
- **Slots:** `default`

### `Heading`
Section header with optional collapsible content body. When the `default` slot has content, the section becomes collapsible via Bootstrap collapse and exposes `.expand()` / `.collapse()` on `<kit-heading>`.
- **Props:** `icon`, `title`, `description`, `collapsed` (boolean), `sidenav`
- **Slots:** `description`, `controls`, `default`

### `Wrapper`
Conditional element wrapper.
- **Props:** `If` (default `true`), `Tag` (default `'div'`), `...props` (forwarded as HTML attributes)
- **Slots:** `default`

### `Link`
Styled Bootstrap link supporting safe external/popup links, icons, tooltips, and reload behavior.
- **Props:** `href`, `popup`, `icon`, `text`, `tooltip`, `color`, `reload`
- **Slots:** `default`

### `Breadcrumbs`
Empty `<nav><ol class="breadcrumb"></ol></nav>` scaffold.

---

## Forms & Inputs

### `Form`
Full-featured AJAX form submitting to an Astro server action (`actions.*`) via CSRF-protected `request()`. Automatically encrypts `props` into a session-bound `_p` hidden input using `toActionProps()`.

- **Core props:**
  - `id` — HTML id on `<form>`
  - `action` — Astro action reference (e.g. `actions.profile.update`)
  - `method` (default `'POST'`)
  - `props` (default `{}`) — **trusted server-side data**, encrypted into `_p`
  - `input` (default `{}`) — hidden plain `<input type="hidden">` values
  - `params` (default `{}`) — query parameters appended to the action URL
  - `confirm` — `true` (`'Are you sure?'`) or custom confirmation prompt string
  - `button`, `menu`, `dialog` — layout modes (setting `button` or `menu` implies `error-toast`)
- **Success props:**
  - `success-refresh`, `success-redirect`, `success-reload`
  - `success-partial`, `success-partial-parent`, `success-partial-target`, `success-partial-position`
    - When `success-partial` is set and `success-partial-position` is omitted: defaults to `'insert'` if a parent/target selector is given, otherwise `'replace'` (replaces the form).
    - Valid positions: `'insert'`, `'replace'`, `'before'`, `'prepend'`, `'append'`, `'after'`, `'text'`.
  - `success-dialog`, `success-dialog-size`, `success-dialog-icon`, `success-dialog-head`, `success-dialog-redirect`
  - `success-toast`, `success-toast-icon`, `success-toast-head`, `success-toast-body`
  - `success-callback`, `success-callback-args`
  - `success-remove-parent` (`true` removes the `<kit-form>`, or CSS selector for `closest(...)`)
  - `success-retain-inputs` (keep form values after success instead of resetting)
- **Error props:**
  - `error-toast`, `error-toast-icon`, `error-toast-head`, `error-toast-body`
  - `error-scroll` (smooth scroll form into view on error/reset)
- **Slots:** `default`

### `FormButtonSubmit`
Submit button with built-in `<Loader>` and icon swap during submission.
- **Props:** `id`, `color` (default `'primary'`), `icon` (default `'check-circle-fill'`), `text` (default `'Submit'`), `size`, `tooltip`, `badge-text`, `badge-color`, `disabled`

### `FormButtonReset`
Reset button with confirmation prompt.
- **Props:** `color` (default `'secondary'`), `icon` (default `'x-square'`), `text` (default `'Reset'`), `size`, `badge-text`, `badge-color`, `confirm` (default `'Are you sure you want to reset this form? You will lose all of your changes!'`)

### `FormInputField`
Text/number/date/time/etc. input with optional prepend/append, remote datalist lookup, redirect action button, clipboard copy, clear, and reset helpers.
- **Props:** `idx` (default `0`), `type` (default `'text'`), `step`, `options` (datalist options), `endpoint` (remote lookup URL returning devalue-encoded `[value, label][]`), `redirect`, `redirect-popup`, `name`, `value`, `label`, `required`, `inputmode`, `icon`, `prepend`, `append`, `placeholder`, `description`, `timezone`, `readonly`, `disabled`, `plaintext`, `clipboard`, `clearable`, `resetable`, `selectall`, `autocomplete` (default `false` → `'off'`; `true` → `'on'`; or custom string)

### `FormInputSelect`
`<select>` input supporting single or multiple selection.
- **Props:** `idx` (default `0`), `options` (default `[]` — array, `Map`, or object), `multiple`, `name`, `value`, `label`, `required`, `disabled`, `placeholder`, `description`, `autocomplete` (default `false`)

### `FormInputTextarea`
Textarea with optional EasyMDE Markdown rich-text editor (`richtext`), storing pure Markdown and rendering previews via `renderMarkdown()`.
- **Props:** `idx` (default `0`), `label`, `required`, `name`, `value`, `rows`, `description`, `placeholder`, `richtext`, `readonly`, `disabled`, `autocomplete` (default `false`)

### `FormInputCheckbox`
Checkbox input with optional confirmation dialog when checking.
- **Props:** `idx` (default `0`), `name`, `value`, `label`, `required`, `confirm` (`true` or custom string), `disabled`, `description`

### `FormInputList`
Dynamic repeatable row container backed by an inert `<template>`. Place `FormInputListField` and/or `FormInputListSelect` inside its slot.
- **Props:** `label`, `description`, `add-text` (default `'Add Item'`), `values` (default `[]` — array of strings or arrays for multi-field rows)
- **Slots:** `default`

### `FormInputListField`
Input row child for `FormInputList`.
- **Props:** `name`, `type`, `options`, `endpoint`, `focus`, `selectall`, `placeholder`, `inputmode`, `autocomplete` (default `false`)

### `FormInputListSelect`
Select row child for `FormInputList`.
- **Props:** `name`, `options` (default `[]`), `focus`, `autocomplete` (default `false`)

---

## Buttons & Menus

### `Button`
Basic Bootstrap button.
- **Props:** `id`, `type` (default `'button'`), `color` (default `'secondary'`), `icon`, `text`, `size`, `tooltip`, `badge-text`, `badge-color`, `disabled`

### `ButtonGroup`
Bootstrap `.btn-group` container.
- **Slots:** `default`

### `ButtonLink`
Navigation button rendered as `<a>`.
- **Props:** `id`, `href`, `size`, `popup`, `reload`, `icon`, `text`, `tooltip`, `disabled`, `color` (default `'secondary'`), `badge-text`, `badge-color`

### `ButtonRedirect`
Navigation button with loader state and optional client-side expiration timer + tooltip (ideal for short-lived presigned URLs or OAuth links).
- **Props:** `id`, `href`, `size`, `reload`, `icon` (default `'circle-fill'`), `text`, `tooltip`, `expires` (seconds), `expired-tooltip` (default `'Link expired, refresh the page.'`), `color` (default `'primary'`), `badge-text`, `badge-color`

### `ButtonAction`
Single-button `<Form button>` wrapper that submits directly to an Astro action.
- **Props:** `id`, `color`, `icon`, `text`, `size`, `tooltip`, `action`, `confirm`, `props`, `params`, `input`, `badge-text`, `badge-color`, `success-refresh`, `success-redirect`, `success-reload`, `success-partial`, `success-partial-parent`, `success-partial-target`, `success-partial-position`, `success-dialog`, `success-dialog-size`, `success-dialog-icon`, `success-dialog-head`, `success-dialog-redirect`, `success-toast`, `success-toast-icon`, `success-toast-head`, `success-toast-body`, `success-callback`, `success-callback-props`, `success-remove-parent`, `error-toast-icon`, `error-toast-head`, `error-toast-body`

### `ButtonCallback`
Button that invokes a registered client callback via `callbacks.use(callback, { icon, text, partial, dialog, toast, props })`.
- **Props:** `id`, `type` (default `'button'`), `color` (default `'primary'`), `icon` (default `'circle-fill'`), `text` (default `'Click'`), `size`, `tooltip`, `callback`, `callback-props`, `badge-text`, `badge-color`, `remove-parent`

### `ButtonRemote`
Button that fetches a same-origin endpoint/partial/dialog/toast (with `props`/`params` encrypted via `toSecureUrl()`) or polls a `heartbeat` URL (`HEAD`, repeats while HTTP `202`).
- **Props:** `id`, `type` (default `'button'`), `color` (default `'primary'`), `icon` (default `'circle-fill'`), `text` (default `'Click'`), `size`, `tooltip`, `props`, `params`, `disabled`, `loading`, `redirect`, `reload`, `badge-text`, `badge-color`, `dialog`, `dialog-size`, `dialog-icon`, `dialog-head`, `dialog-redirect`, `toast`, `toast-icon`, `toast-head`, `endpoint`, `endpoint-callback`, `endpoint-callback-args`, `heartbeat`, `heartbeat-time` (ms, default `5000`), `heartbeat-text`, `partial`, `partial-parent`, `partial-target`, `partial-position` (defaults to `'insert'` when target/parent given, else `'replace'`), `remove-parent`

### `MenuButton`
Button toggle with Bootstrap 6 dropdown menu.
- **Props:** `text`, `icon`, `size`, `form`, `color` (default `'secondary'`), `badge-text`, `badge-color`, `align-end`
- **Slots:** `default`

### `MenuToggle`
Custom toggle element with Bootstrap 6 menu (used e.g. for `UserMenu`).
- **Props:** `text`, `icon`, `align-end`
- **Slots:** `toggle`, `default`

### `MenuItemLink`
Navigation link inside a menu.
- **Props:** `href`, `text`, `popup`, `reload`, `icon`

### `MenuItemCallback`
Menu item that invokes a registered client callback with loader state and automatic menu close.
- **Props:** `id`, `icon` (default `'circle-fill'`), `text` (default `'Click'`), `tooltip`, `callback`, `callback-props`, `badge-text`, `badge-color`, `remove-parent`

### `MenuItemHeading`
Section heading inside a menu.
- **Props:** `text`

### `MenuItemDivider`
Horizontal divider inside a menu (no props).

---

## Dialogs & Feedback

### `Dialog`
Native `<dialog>` wrapper styled for Bootstrap 6 with keyboard shortcuts (`Ctrl+Enter`, `Ctrl+X`, `Ctrl+Left`, `Ctrl+Right`).
- **Props:** `id`, `icon`, `head`, `size`, `prev`, `next`, `close`, `scroll`
- **Slots:** `default`, `footer`

### `DialogButtonOpen`
Button that opens an embedded `Dialog`.
- **Props:** `id`, `color` (default `'secondary'`), `icon`, `text`, `tooltip`, `group` (default `false`), `size`, `dialog-icon`, `dialog-head`, `dialog-size`, `dialog-prev`, `dialog-next`, `dialog-close`, `dialog-scroll`, `group-end`, `badge-text`, `badge-color`
- **Slots:** `default`, `footer`

### `DialogButton`
Footer navigation/action button used inside `Dialog`.
- **Props:** `id`, `color` (default `'secondary'`), `icon`, `text`, `size`, `prev`, `next`, `tooltip`, `badge-text`, `badge-color`

### `DialogButtonClose`
Close button for `Dialog`.
- **Props:** `icon` (default `'x-square'`), `text` (default `'Close'`), `badge-text`, `badge-color`, `color` (default `'secondary'`)

### `Alert`
Single-line Bootstrap alert supporting direct props or an Astro `action-result`.
- **Props:** `type` (`primary | accent | success | danger | warning | info | inverse | secondary`), `icon`, `name`, `text`, `error`, `dismissible` (default `true`), `action-result`

### `AlertBox`
Multi-line alert box with heading, body, and optional slot content.
- **Props:** `type`, `icon`, `name`, `text`, `body`, `error`, `dismissible` (default `true`), `action-result`
- **Slots:** `default`

### `Status`
Badge-style status indicator with preset icons and colors.
- **Props:** `type`, `icon`, `color`, `text`
- **Preset `type` values:** `primary`, `accent`, `info` (fallback), `success`, `warning`, `danger`, `pending`, `waiting`, `running`, `paused`, `stopped`, `terminated`, `restarting`, `loading`

### `Badge`
Bootstrap badge with optional icon or spinner.
- **Props:** `color` (default `'secondary'`), `icon`, `text`, `loading`

### `Icon`
Bootstrap Icons (`bi bi-*`) element with reserved `1em` width to prevent layout jitter.
- **Props:** `name`, `color`, `tooltip`, `size`, `hidden`

### `Loader`
Spinner element controlled via `.show()` / `.hide()` on `<kit-loader>`.
- **Props:** `hidden`, `size`, `margin-start`, `margin-end`

### `Asterisk`
Required-field indicator with tooltip.
- **Props:** `color` (default `'primary'`), `size` (default `'xs'`), `tooltip` (default `'Required'`)

### `Avatar`
User avatar image with bundled fallback placeholder, optional text label, and status indicator.
- **Props:** `picture`, `text`, `size`, `color`, `status`, `alt` (default `'avatar'`), `grayed-out`

### `Markdown`
Safely renders Markdown text to HTML via `renderMarkdown()` (raw HTML escaped, unsafe link/image protocols blocked).
- **Props:** `text`, `class`

---

## Data & Pagination

### `Table`
Bootstrap table supporting column width classes and optional loading state.
- **Props:** `head` (default `[]` — array of strings or `[label, width]` tuples), `load` (default `true`), `small`, `responsive`
- **Width tokens:** `shrink`, `xs`, `sm`, `md`, `lg`, `5%`, `10%`, `15%`, `20%`, `25%`, `30%`, `33%`, `40%`, `50%`, `60%`, `75%`, `100%`
- **Slots:** `head`, `default`

### `TableData`
Renders rows into a table using a scoped default slot `(item, index, localIndex)` with optional pagination trigger.
- **Props:** `data` (default `[]`), `more`, `total`, `partial`

### `LoadMore`
Renders a list of items via scoped default slot `(item, index, localIndex)` with a `Load More` / `No More` / `None Found` button backed by `partial`.
- **Props:** `data`, `more`, `total`, `partial`, `partial-replace`, `button-load-text` (default `'Load More'`), `button-load-icon` (default `'arrow-down-circle-fill'`), `button-done-text` (default `'No More'`), `button-done-icon` (default `'x-octagon'`), `button-none-text` (default `'None Found'`), `button-none-icon` (default `'x-octagon'`)

---

## Files & S3

These components interact directly with AWS S3 via `astro-kit/aws/s3` using `AWS_S3_DEFAULT_BUCKET_NAME` by default.

### `FileUploadButton`
Button opening a dialog containing `FileUploadForm`.
- **Props:** `color` (default `'primary'`), `icon` (default `'cloud-arrow-up-fill'`), `text` (default `'Upload'`), `title`, `label`, `description`, `bucket`, `prefix`, `filename`, `filetypes`, `expires`

### `FileUploadForm`
Browser-direct S3 presigned POST upload form with client-side MIME/size validation.
- **Props:** `upload-button-icon` (default `'cloud-arrow-up-fill'`), `upload-button-text` (default `'Upload'`), `reset-button-text` (default `'Close'`), `success-redirect`, `label`, `description`, `bucket` (default `AWS_S3_DEFAULT_BUCKET_NAME`), `prefix`, `filetypes`, `filename`, `max-size` (MB, default `1`), `expires` (seconds, default `3600`), `dialog`

### `FileItem`
Displays a single S3 object with optional preview, download, delete, and size actions.
- **Props:** `label`, `description`, `item` (pre-fetched S3 object), `bucket`, `prefix`, `filename`, `key`, `include-preview`, `include-download`, `include-delete`, `include-size`, `refresh-on-delete`, `reload-on-delete`

### `FileItemList`
Lists S3 objects under a `prefix` (or renders a pre-fetched `items` array).
- **Props:** `items`, `label`, `description`, `bucket`, `prefix`, `include-preview`, `include-download`, `include-delete`

### `FileImage`
Renders a signed S3 preview image with bundled placeholder fallback.
- **Props:** `item`, `bucket`, `prefix`, `filename`, `key`, `size`, `height`, `width`, `circle`, `border`, `grayed-out`

---

## Astro Helpers (`astro-kit/astro/*`)

### `astro-kit/astro/client` (browser)
- `uuid()` — CSPRNG v4 UUID generator (`crypto.randomUUID()`).
- `isSafeUrl(url, options)` — validates URLs against dangerous schemes and (by default) enforces same-origin.
- `getAstroConfig()` — parses `<meta name="astro-config">`.
- `request(url, init)` — same-origin `fetch()` wrapper that blocks unsafe/external URLs, attaches `x-astro-csrf-token` on mutating requests, and serializes plain objects as JSON.
- `navigate(url, { reload, allowExternal })` — safe wrapper around Astro View Transitions `navigate()`.
- `partial(text, targetElement, targetPosition = 'insert')` — scrubs untrusted HTML/SVG/scripts/attributes (allowing `<template>` recursively and strictly validated same-origin Astro module scripts), updates the DOM, and dispatches `astro-kit:partial` on `document`.
- `callbacks` — `{ add(name, fn, route?), get(name, route?), use(name, args?, route?) }`. Omit `route` for page-scoped callbacks; pass `'*'` for global component callbacks (`'ComponentName.action'`).
- `getThemeSetting()` — returns `'light'`, `'dark'`, or `'auto'` (from `<html data-bs-theme>`).
- `getTheme()` — returns `'light'` or `'dark'`, resolving `'auto'` via `prefers-color-scheme`.
- `setTheme(theme)` — sets `'light'`, `'dark'`, or `'auto'` live on `<html>` and persists/deletes the `bs-theme` cookie (1-year expiry, `path: '/'`, `sameSite: 'lax'`).
- `toggleTheme()` — smart 2-state toggle flipping between `'light'` and `'dark'` based on `getTheme()`.
- `logout(url = '/logout')` — sends a CSRF-protected `POST` to the logout endpoint, validates the returned `logoutUrl`, redirects the browser with `window.location.assign()`, and returns the `Response`.

### `astro-kit/astro/actions` (server)
- Re-exports `actions`, `ActionError`, `isActionError`, `isInputError` from `astro:actions`.
- `defineAction({ input = z.object(), handler })` — wraps Astro's `defineAction` and transparently decrypts/verifies `_p` into `context.props` (failing closed if invalid).
- `getActionName(context)`, `getActionData(context, handler)`, `getActionResult(context, handler)`.

### `astro-kit/astro/schema` (server)
- `z` — re-export of `astro/zod`.
- `zx` — `uuid`, `timestamp`, `datetime`, `localtime`, `dateonly`, `timeonly`, `zipcode`, `phone`, `checkbox`, `file({ error, maxSize, types })`.

### `astro-kit/astro/secureProps` (server)
Requires `ASTRO_KEY` (reads `process.env.ASTRO_KEY || import.meta.env?.ASTRO_KEY`).
- `default secureProps(context, { required = false })` — reads and verifies `_p` query param bound to `url.pathname` and active session ID.
- `toActionProps(context, actionName, props)` / `fromActionProps(context, actionName, cipherText)`.
- `toSecureUrl(context, path, { props, params })`.
- `toSecureProps(props, additionalData)` / `fromSecureProps(cipherText, additionalData)`.

### `astro-kit/astro/session` (server)
- `hasSession({ cookies })`
- `getCognitoSession({ session })`
- `generateAuthorization({ cookies }, { expiresIn })`
- `authorizeSession({ url, cookies, session })`
- `deleteSession({ session })`
- `updateSessionUserAttributes({ session }, attributes)`

### `astro-kit/astro/endpoints` (server)
- `response(body)`, `responseJSON(body)`, `responseCode(code)`

### `astro-kit/astro/message` (server)
- `toMessageUrl({ title, body, link, expiresIn })`
- `redirectMessage(context, options)`
- `getMessage({ url })`

---

## Middleware (`astro-kit/middleware/*`)

`astroKit()` automatically wires the framework middleware around your app's `app/middleware/index.js` using Astro's `pre` and `post` middleware order:

1. **`pre` (runs before app middleware):** `utc` (fail-fast UTC check) → `security-csp` → `theme` → `module`
2. **Your `app/middleware/index.js`:** app-specific auth and RBAC (e.g. `sessionHandler`, `adminHandler`)
3. **`post` (runs after app middleware):** `action` → `endpoint`

So `app/middleware/index.js` only needs:

```js
import { sequence } from 'astro:middleware';
import sessionHandler from './session';
import adminHandler from './admin';

export const onRequest = sequence(sessionHandler, adminHandler);
```

Customize CSP or add extra S3 buckets in `astro.config.mjs`:

```js
astroKit({
  s3Buckets: ['media-bucket', { bucket: 'west-bucket', region: 'us-west-2' }],
  csp: {
    imgSrc: ['https://*.googleusercontent.com'],
  },
})
```

The default S3 bucket (`AWS_S3_DEFAULT_BUCKET_NAME`) is automatically added to `connectSrc` and `imgSrc` when `s3: true`. Set `csp: false` to disable CSP or `middleware: false` to wire the exported handlers manually (the fail-fast UTC check still runs).

Exported handlers:

- **`security-csp`** — `createSecurityCspHandler({ scriptSrc, styleSrc, imgSrc, fontSrc, connectSrc, formAction, frameSrc, workerSrc, reportOnly, isDev })`. Sets strict CSP, security headers, and `Cache-Control: no-store` on authenticated non-prerendered responses (including redirects).
- **`theme`** — Reads `bs-theme` cookie and sets `locals.theme` (`'light'`, `'dark'`, or `'auto'` when unset). Place early so error pages always have a theme.
- **`module`** — Attaches the matched route module's exports (e.g. `authenticated = false`) to `locals.module` (covers both host pages and injected routes).
- **`action`** — Enforces CSRF (`x-astro-csrf-token`), blocks unauthenticated RPC action bypasses, forwards `X-Action-Redirect`, and replays flash state.
- **`endpoint`** — Enforces CSRF (`x-astro-csrf-token`) on all non-`GET`/`HEAD`/`OPTIONS` authenticated endpoints (skips prerendered routes and `export const authenticated = false`).

---

## AWS Helpers (`astro-kit/aws/*`)

- **`cognito`** — `cognitoClientId`, `cognitoRedirectPath`, `generateCodeVerifier`, `generateAuthorizeUrl`, `generateLogoutUrl`, `verifyIdToken`, `verifyAuthorizationCode`, `updateUserAttributes`.
- **`dynamodb`** — `ddbClient`, `docClient` (`removeUndefinedValues: true`).
- **`dynamodb-session-driver`** — default export `dynamodbSessionDriver({ ttl = 43200 })` (fixed TTL via `if_not_exists`).
- **`s3`** — `s3Client`, `getObject`, `listObjects`, `getSignedPreviewUrl`, `getSignedDownloadUrl`, `getSignedDeleteUrl`, `createPresignedUploadPost`.

---

## Core Utilities & Constants

- **`astro-kit/arrays`** — `zipMap`, `zipObject`, `zipArray`, `zipQuery`, `pivotArray`.
- **`astro-kit/crypto`** *(server-only, synchronous `node:crypto`)* — `uuid`, `token(bytes = 32)`, `safeEqual(a, b)`, `sha256`, `sha256Hex`, `sha256B64`, `sha256B64url`.
- **`astro-kit/markdown`** — `renderMarkdown(text)` (`html: false`, protocol validation).
- **`astro-kit/time`** — timezone-aware `date-fns`/`@date-fns/tz` helpers: `now`, `nowString`, `nowLocalString`, `today`, `todayString`, `clockString`, `toString`, `toLocalString`, `toLocalDateAndTimeString`, `convertLocalToUTC`, `convertUTCToLocal`, `convertUTCToLocalDateAndTime`, `convertLocalDateAndTimeToUTC`, `toUnix`, `fromUnix`, `parse`, `parseLocal`, `parseLocalDateAndTime`, `format`.
- **`astro-kit/constants/Conditions`** — default `Map` + `SortKeyConditions`, `StringConditions`, `NumberConditions`, `BinaryConditions`, `DateConditions`.
- **`astro-kit/constants/USStates`** — default `Map` of US state codes/names.
- **`astro-kit/constants/USTimeZones`** — default array of US IANA time zones.

---

## Styles (`astro-kit/scss`)

Import once in your app's SCSS entry file:

```scss
@use "astro-kit/scss";
```

To override or add Bootstrap 6 theme colors, pass `$theme-colors` via `with (...)`. Overrides are deep-merged onto Astro Kit's defaults so untouched colors and tokens are preserved. Only `$theme-colors` is exposed for Sass configuration.

```scss
@use "astro-kit/scss" with (
  $theme-colors: (
    "primary": (
      "base": var(--teal-500),
      "fg": light-dark(var(--teal-600), var(--teal-300)),
    ),
    "brand": (
      "base": var(--purple-500),
      "fg": light-dark(var(--purple-600), var(--purple-300)),
      "contrast": var(--white),
    ),
  )
);
```

Includes Bootstrap 6 with Astro Kit's theme tokens, Bootstrap Icons, light/dark/`auto` system preference support via `data-bs-theme`, `.kit-theme-light` / `.kit-theme-dark` visibility helpers, and fixes for Bootstrap 6 dialogs/menus/collapse/icons.
