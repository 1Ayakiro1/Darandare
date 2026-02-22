/**
 * Post-build script for SPA/Tauri.
 * - If dist/client/index.html exists and contains RR globals (from React Router build with ssr:false),
 *   we inject our preloader (styles + div) and optionally fix script src for Tauri (base './').
 *   We do NOT replace the file — HydratedRouter needs window.__reactRouterContext etc.
 * - If RR index is missing, fall back to generating from our template + manifest (no RR globals →
 *   only works if entry.client uses createBrowserRouter, not HydratedRouter).
 */
import { readFileSync, writeFileSync, existsSync, readdirSync, copyFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const clientDir = join(root, 'dist', 'client');
const assetsDir = join(clientDir, 'assets');

/** Workaround for Tauri asset protocol: some environments (font cache / WebView) request chunk with I/l swapped in hash; duplicating assets avoids 404 → index.html → wrong MIME → reload loop. Can be removed if no longer reproducible. */
function swapIlInHash(s) {
  return s.replace(/I/g, '\u200b').replace(/l/g, 'I').replace(/\u200b/g, 'l');
}

function ensureTauriAssetCopies() {
  if (!existsSync(assetsDir)) return;
  const files = readdirSync(assetsDir);
  let copies = 0;
  for (const f of files) {
    if (!f.endsWith('.js') && !f.endsWith('.css')) continue;
    const match = f.match(/^(.+)-([a-zA-Z0-9]+)\.(js|css)$/);
    if (!match) continue;
    const [, name, hash, ext] = match;
    const altHash = swapIlInHash(hash);
    if (altHash === hash) continue;
    const altName = `${name}-${altHash}.${ext}`;
    const src = join(assetsDir, f);
    const dest = join(assetsDir, altName);
    if (!existsSync(dest)) {
      copyFileSync(src, dest);
      copies++;
    }
  }
  if (copies) console.log('[generate-spa-index] Tauri: duplicated', copies, 'assets (I/l hash variant)');
}

/** Fix dynamic import() from scripts in /assets/: "./assets/xxx" resolves to /assets/assets/xxx. Use "/assets/xxx" so it resolves to origin + /assets/xxx. Needed for preview and Tauri. */
function fixManifestAssetPaths() {
  if (!existsSync(assetsDir)) return;
  const files = readdirSync(assetsDir).filter((f) => f.startsWith('manifest-') && f.endsWith('.js'));
  for (const f of files) {
    const p = join(assetsDir, f);
    let content = readFileSync(p, 'utf-8');
    const next = content.replace(/\.\/assets\//g, '/assets/');
    if (next !== content) {
      writeFileSync(p, next, 'utf-8');
      console.log('[generate-spa-index] Fixed manifest asset paths in', f);
    }
  }
}

const manifestPath = join(clientDir, '.vite', 'manifest.json');
const templatePath = join(root, 'index.html');
const outPath = join(clientDir, 'index.html');

const forTauri = process.env.BUILD_FOR_TAURI === '1' || process.env.BUILD_FOR_TAURI === 'true';

// Preloader snippet to inject when RR index has no preloader. Must match app/critical-head-content.ts + root.tsx Layout (same structure for hydration).
const PRELOADER_STYLES = `
  <style>
    html:has(#app-preloader:not([data-hidden])) { overflow: hidden; }
    #app-preloader, #app-preloader * { box-sizing: border-box !important; margin: 0 !important; padding: 0 !important; }
    #app-preloader {
      position: fixed !important; inset: 0 !important; z-index: 99999 !important;
      display: flex !important; flex-direction: column !important; align-items: center !important; justify-content: center !important;
      background: hsl(var(--preloader-bg, 0 0% 93%)) !important;
      transition: opacity 0.35s ease-out, visibility 0.35s ease-out !important;
      contain: layout style paint !important;
    }
    #app-preloader[data-hidden] { opacity: 0 !important; visibility: hidden !important; pointer-events: none !important; }
    #app-preloader .preloader-logo {
      width: 100px !important; height: 100px !important;
      background-color: hsl(var(--preloader-color)) !important;
      -webkit-mask: url(./aetheris_logo.svg) center/contain no-repeat;
      mask: url(./aetheris_logo.svg) center/contain no-repeat;
      animation: preloader-enter 0.5s ease-out forwards !important;
    }
    @keyframes preloader-enter { 0% { opacity: 0; transform: scale(0.9); } 100% { opacity: 1; transform: scale(1); } }
  </style>`;

const PRELOADER_DIV =
  '<div id="app-preloader" aria-hidden="false" aria-label="Loading"><div class="preloader-logo"></div></div>';

let html;

if (existsSync(outPath)) {
  html = readFileSync(outPath, 'utf-8');
  if (html.includes('__reactRouterContext') || html.includes('__reactRouterManifest')) {
    // RR-generated index: keep it and inject preloader only
    if (!html.includes('id="app-preloader"')) {
      if (html.includes('</head>')) {
        html = html.replace('</head>', PRELOADER_STYLES + '\n</head>');
      }
      if (html.includes('<body>')) {
        html = html.replace('<body>', '<body>\n' + PRELOADER_DIV);
      } else if (html.includes('<body ')) {
        html = html.replace(/<body([^>]*)>/, '<body$1>\n' + PRELOADER_DIV);
      }
    }
    fixManifestAssetPaths();
    if (forTauri) {
      html = html.replace(/src="\/(assets\/[^"]+)"/g, 'src="./$1"');
      html = html.replace(/href="\/(assets\/[^"]+)"/g, 'href="./$1"');
      ensureTauriAssetCopies();
    }
    writeFileSync(outPath, html, 'utf-8');
    console.log('[generate-spa-index] Injected preloader into RR index, wrote', outPath);
    process.exit(0);
  }
}

// Fallback: no RR index or no globals — generate from template + manifest (entry will need createBrowserRouter or RR will throw)
if (!existsSync(manifestPath)) {
  console.warn('[generate-spa-index] No manifest at', manifestPath);
  process.exit(0);
}

const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));
const entryKey = Object.keys(manifest).find(
  (k) => k === 'app/entry.client.tsx' || (manifest[k] && manifest[k].file && manifest[k].file.includes('entry.client'))
);
const entry = entryKey ? manifest[entryKey] : null;
const scriptFile = entry?.file;

if (!scriptFile) {
  console.warn('[generate-spa-index] No entry.client in manifest');
  process.exit(0);
}

html = readFileSync(templatePath, 'utf-8');
const scriptSrc = scriptFile.startsWith('/') ? scriptFile : './' + scriptFile.replace(/\\/g, '/');
const scriptTag = `  <script type="module" src="${scriptSrc}"></script>`;
if (html.includes('</body>') && !html.includes(scriptFile)) {
  html = html.replace('</body>', `${scriptTag}\n</body>`);
}

writeFileSync(outPath, html, 'utf-8');
console.log('[generate-spa-index] Wrote from template (no RR globals)', outPath);
