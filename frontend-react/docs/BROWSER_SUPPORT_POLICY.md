# Browser & WebView Support Policy

**Updated:** 2026-03-01

## Supported targets

| Browser / Environment | Minimum version | Notes |
|-----------------------|-----------------|-------|
| Chrome / Edge         | 116+            | `color-mix(in oklch)` baseline |
| Firefox               | 113+            | `oklch()` added |
| Safari (desktop/iOS)  | 16+             | `oklch()` + `color-mix` + `dvh` |
| iOS WebKit (in-app)   | 16+             | Matches Safari iOS |
| Tauri WebView (macOS) | WKWebView ≥ Safari 16 equivalent | |
| Android Chrome        | 116+            | |

Older versions receive **graceful degradation**: the app loads and is usable,
but some surface colours and hover states fall back to static approximations.

---

## CSS feature matrix

| Feature | Min supported | Fallback strategy |
|---------|--------------|-------------------|
| `dvh` / `svh` / `lvh` | Chrome 108, FF 101, Safari 15.4 | `100vh` declared first in `.h-screen-dynamic` |
| `color-mix(in oklch)` | Chrome 116, FF 113, Safari 16.2 | `@supports not` block in `index.css` sets static HSL fallbacks |
| `oklch()` colour values | Chrome 111, FF 113, Safari 15.4 | Static `hsl()` equivalents for `--highlight` / `--brand` where critical |
| `@property` (typed vars) | Chrome 85, FF 128, Safari 15.4 | Initial-values chosen to be acceptable light-mode defaults |
| `::view-transition-*` | Chrome 111, FF 135, Safari 18 | Legacy `[data-theme-transitioning]` transition in `themeStoreUtils.ts` |
| `:has()` | Chrome 105, FF 121, Safari 15.4 | Preloader overflow lock: `:has()` + class `.preloader-active` on `html` (fallback when `:has()` not supported); 8 s safety timeout removes class |
| `text-wrap: balance` | Chrome 130, FF 121, Safari 17.5 | Cosmetic; silently ignored in older browsers |
| `scrollbar-gutter: stable` | Chrome 94, FF 97, Safari 15.8 | Layout shift cosmetic; ignored gracefully |
| `contain: layout style paint` | Chrome 52, FF 69, Safari 15.4 | Preloader performance hint; ignored gracefully |
| Modal/drawer max height | — | Use utility `.max-h-modal-dynamic` (92vh then 92dvh) in `index.css`; drawer and responsive-modal use it |

---

## Build tooling

| Tool | Configuration |
|------|--------------|
| **Vite `build.target`** | `['chrome116', 'firefox113', 'safari16', 'edge116']` in `vite.config.ts` |
| **browserslist** | `package.json` `"browserslist"` field — consumed by Autoprefixer |
| **Autoprefixer** | `postcss.config.js` — reads browserslist, auto-generates `-webkit-` prefixes |
| **@vitejs/plugin-legacy** | Not used — targets are modern enough; add if IE/very-old Safari support needed |

---

## E2E testing

Playwright projects (`playwright.config.ts`):

| Project | Engine | Device |
|---------|--------|--------|
| `chromium` | Blink | Desktop Chrome |
| `webkit` | WebKit | Desktop Safari |
| `firefox` | Gecko | Desktop Firefox |
| `mobile-safari` | WebKit | iPhone 14 |
| `mobile-chrome` | Blink | Pixel 7 |

**Install browsers before first run:**
```bash
npx playwright install --with-deps
```

**Run all projects:**
```bash
npm run test:e2e
```

**Run a single project:**
```bash
npx playwright test --project=webkit
```

---

## Security headers

Applied in two places so both preview (`node server.js`) and Cloudflare Pages
deployments are covered:

| Header | Value | Purpose |
|--------|-------|---------|
| `X-Content-Type-Options` | `nosniff` | Prevents MIME-sniffing; stops browsers executing HTML as JS |
| `X-Frame-Options` | `SAMEORIGIN` | Clickjacking protection |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | No URL leakage to third-party origins |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=()` | Deny unused browser APIs |
| `Cache-Control` on `/assets/*` | `public, max-age=31536000, immutable` | Safe — Vite uses content hashes |
| `Cache-Control` on `index.html` | `no-store` | Always fetch latest asset references after deploy |

Files:
- `public/_headers` — Cloudflare Pages
- `server.js` — Express preview server

**CSP (Content-Security-Policy)** is intentionally not set. A strict CSP requires auditing every inline script and script source (theme, preloader, React Router manifest). Adding CSP without that audit would break the app. When you are ready: audit scripts, then add CSP (e.g. nonces or hashes for inline scripts). Prefer doing this in a dedicated change.

---

## Preloader: two sources of truth

Preloader markup and styles exist in two places and must stay in sync:

| Place | File | Purpose |
|-------|------|---------|
| Dev / Vite entry | `index.html` + `app/critical-head-content.ts` | First paint before React |
| Post-build inject | `scripts/preloader-snippet.js` + `scripts/generate-spa-index.js` | RR build output and Tauri |

When changing preloader HTML, styles, or the `.preloader-active` class: update **both** `app/critical-head-content.ts` and `scripts/preloader-snippet.js`, and ensure `index.html` matches the same behaviour (class on `html`, safety script removes it).

---

## Known limitations & Tauri specifics

- **I/l hash swap** (`scripts/generate-spa-index.js`): Tauri WebView on some macOS
  versions requests asset chunks with I/l characters swapped in the hash.
  Workaround: duplicate assets with the alternate hash at build time.
  Remove when no longer reproducible with the current Tauri/WKWebView version.

- **Service Worker disabled in Tauri**: Workbox is skipped (`BUILD_FOR_TAURI=1`)
  because `navigateFallback` in an `asset://` origin causes MIME-type errors.

- **Tauri build: no manualChunks**. In `vite.config.ts`, when `BUILD_FOR_TAURI=1`, Rollup
  does not use `manualChunks`; chunking is automatic so dependency order is always
  respected. This avoids "Cannot access 'A' before initialization" in the WebView.
  The web/browser build still uses manualChunks for parallel load and smaller parse per chunk.
  See `docs/PERFORMANCE_AND_TAURI_ANALYSIS.md`.

---

## Updating this policy

When bumping minimum targets (e.g. raising Safari floor), update:
1. `"browserslist"` in `package.json`
2. `build.target` in `vite.config.ts`
3. This document
4. Remove any `@supports not` blocks that are no longer needed
