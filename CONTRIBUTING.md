# Contributing to Astro Kit

Internal developer guide for working on the `astro-kit` framework itself. If you are *using* `astro-kit` to build an app, see [`README.md`](./README.md), [`kit/README.md`](./kit/README.md), and [`kit/AGENTS.md`](./kit/AGENTS.md).

## Repository Layout

This single repository serves three roles:

```text
├── kit/                <- Published npm package source (`"files": ["kit/**/*", "!kit/**/*.test.js"]`)
├── app/                <- Local kitchen-sink playground & examples (`npm run dev` at root)
├── web/                <- Static assets for the playground
├── template/           <- Clean starter template (`create-astro --template reactive-io/astro-kit/template`)
├── astro.config.mjs    <- Playground Astro config (imports `astroKit()` from `'astro-kit'`)
└── package.json        <- Root `astro-kit` package with `"exports"` and peerDependencies
```

Consumers installing `astro-kit` receive **only** `kit/` (minus `*.test.js`), `README.md`, and `package.json`—never `app/`, `template/`, or `CONTRIBUTING.md`.

## Architectural Invariants

### 1. Strict One-Way Dependency Graph

```text
app/  ──▶  kit/components/  ──▶  kit/astro/  ──▶  kit/aws/ & kit/*.js
```

- `kit/` must **never** import from `app/` or `@app/*`.
- `kit/components/utilities.js` stays **zero-import** and strictly private to `kit/components/` (never exported in `package.json` `"exports"`).
- `kit/astro/client-core.js` stays **zero-import** and browser-pure (no `astro:*` virtual module imports) so it can be unit-tested directly in `node --test`. Wrap Astro-specific browser APIs in `kit/astro/client.js`.
- `*-core.js` modules (`client-core.js`, `action-core.js`, `module-core.js`) hold pure testable logic and remain **private** (omitted from `"exports"`).
- `kit/crypto.js` stays **synchronous, server-only** using `node:crypto` (never make `safeEqual` or `sha256*` async/dual-env).
- Keep `kit/astro/session-config.js` free of `astro:env/server` and `secureProps.js` imports so `kit/astro/integration.js` can load it inside `astro.config.mjs` without circular dependencies.

### 2. Web Component Conventions (`kit/components/*.astro`)

All interactive elements use **Light DOM** custom elements (`<kit-*>`) that enhance SSR HTML and auto-upgrade when injected via `partial()`.

- **No `constructor()` for DOM, `dataset`, timers, or listeners.** Use class fields for initial JS state.
- **Standard lifecycle pattern:**
  ```js
  connectedCallback() {
    this._controller?.abort();
    this._controller = new AbortController();
    const { signal } = this._controller;

    // Query DOM, read dataset, attach listeners with { signal }
  }

  disconnectedCallback() {
    this._controller?.abort();
    // Clear timers, dispose Bootstrap instances, cancel pending work
  }
  ```
- **Guard async continuations** with `if (signal.aborted || !this.isConnected) return;` so removing a component via `partial()` never mutates detached nodes or triggers stale alerts/reloads.
- **Guard one-time DOM generation** (e.g. `FormInputList`) with `if (!this._initialized)` so reconnecting an element doesn't duplicate rows.
- **Use inert `<template>`** for repeatable DOM blueprints (never hidden `<div>` templates).
- **Use `astro-kit:partial` event** (dispatched by `partial()`) whenever a global manager (such as `Tooltip.astro`) needs to sync with DOM swaps.
- **Default form input `autocomplete = false`** (`'off'`), generate unique `id`s via `htmlId()`/`htmlKey()`, and never leave orphaned `<label>` tags unassociated with an input.

### 3. Security Invariants

Do not weaken any of these when editing `kit/`:

- **CSP (`kit/middleware/security-csp.js`):** Strict production defaults (`script-src 'self'`, `style-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`). Always set `Cache-Control: no-store` on authenticated non-prerendered responses, including immutable `Response.redirect()` responses.
- **CSRF (`kit/middleware/action-core.js`, `kit/middleware/endpoint.js`):** Unified `x-astro-csrf-token` header compared with `safeEqual()`. Fail closed when missing/mismatched. Only skip on safe HTTP methods, prerendered routes, or explicit `export const authenticated = false;`.
- **Partials (`kit/astro/client-core.js`):** `partial()` must block unsafe tags/protocols/inline handlers/styles/`shadowroot*`, scrub `<template>` contents recursively, allow only strictly validated same-origin Astro module script paths, and enforce same-origin on `request()`.
- **`secureProps` (`kit/astro/secureProps.js`):** Bind ciphertexts with AAD (pathname/action + session ID). Resolve `ASTRO_KEY` lazily via `process.env.ASTRO_KEY || import.meta.env?.ASTRO_KEY`.
- **Sessions (`kit/aws/dynamodb-session-driver.js`):** Fixed TTL at creation via `if_not_exists(expiresAt, :expiresAt)` — never slide `expiresAt` on updates.
- **Markdown (`kit/markdown.js`):** Keep `html: false` and protocol allowlists enabled.
- **Config (`kit/astro/integration.js`):** Default `inlineStylesheets: 'never'` (Astro validates default to `'auto'`) and replace `@astrojs/node`'s default `unstorage/drivers/fs-lite` driver when `session !== false`.
- **Injected routes (`kit/routes/*.js`):** Pass `new URL('../routes/<name>.js', import.meta.url)` to `injectRoute()` so routes resolve identically in both the root repo and `node_modules/astro-kit`.

### 4. Code Style

Follow `eslint.config.js`:
- Single quotes, semicolons, trailing commas, stroustrup braces (`}\nelse {`).
- `no-sequences`, `eqeqeq: ['error', 'smart']`, `no-var`, `array-callback-return` are enforced errors.

## Checklists

### Adding a New Kit Component
1. Create `kit/components/<Name>.astro` (or `kit/components/layout/<Name>.astro`).
2. Export it in `kit/components/index.js` (or `kit/components/layout/index.js`).
3. Keep any private helper imports inside `kit/components/utilities.js`.
4. Add an example page in `app/pages/examples/` if useful.
5. Document props/defaults/slots in `kit/README.md` (and overview row in `README.md`).

### Adding a Public JS Export
1. Place pure JS helpers in `kit/*.js`, Astro-specific modules in `kit/astro/`, AWS modules in `kit/aws/`, middleware in `kit/middleware/`.
2. Add the subpath explicitly to `package.json` `"exports"` (keep `*-core.js` and private helpers excluded).
3. Add a `*.test.js` unit test alongside the module (`npm test` runs `node --test "kit/**/*.test.js"`).
4. Document the export in `kit/README.md`.

### Updating `template/`
- Only put app-owned scaffolding in `template/`. Push shared plumbing into `kit/` (or `kit/routes/`) so existing apps receive updates via `npm install`.
- Run `npm run sync:template` to mirror shared `app/` and `web/` changes into `template/` (and `npm run check:template` to verify there is no drift). The script intentionally excludes `app/pages/examples/`, `app/actions/examples.js`, `app/actions/index.js`, and `app/layouts/Authenticated.astro`.
- Never commit `app/pages/examples/`, `app/actions/examples.js`, or real `.env` values into `template/`.

## Verification Before Committing

```bash
npm run lint
npm test
npm run check:template
AWS_REGION=us-east-1 ASTRO_TELEMETRY_DISABLED=1 XDG_CONFIG_HOME=/tmp npm run build
```

When changing `package.json` `"exports"`, `"files"`, `kit/astro/integration.js`, or `kit/routes/`:
- Run `npm pack --pack-destination /tmp` and inspect the tarball to confirm `app/`, `template/`, `CONTRIBUTING.md`, and `*.test.js` are excluded, and `kit/README.md` + `kit/AGENTS.md` + `kit/routes/*` are included.
- Test building `template/` in `/tmp` with the unpacked tarball in `node_modules/astro-kit` (verifying DynamoDB session driver, host-derived cookie name, injected routes, and `ERR_PACKAGE_PATH_NOT_EXPORTED` on private modules).

## Releasing

1. Ensure `npm run lint`, `npm test`, and `npm run build` pass.
2. Bump `"version"` in `package.json`, commit, and push `main`.
3. Tag the release:
   ```bash
   git tag v1.x.y && git push origin v1.x.y
   ```
4. Never force-move tags (like a moving `latest` tag); consumers should track `#main` or `#semver:^1.0.0`.
