/**
 * Generates dist/client/index.html for SPA when React Router build doesn't emit it.
 * Injects the client entry script from Vite manifest so the app boots without SSR.
 */
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const clientDir = join(root, 'dist', 'client');
const manifestPath = join(clientDir, '.vite', 'manifest.json');
const templatePath = join(root, 'index.html');
const outPath = join(clientDir, 'index.html');

if (!existsSync(manifestPath)) {
  console.warn('[generate-spa-index] No manifest at', manifestPath);
  process.exit(0);
}

const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));
const entryKey = Object.keys(manifest).find((k) => k === 'app/entry.client.tsx' || (manifest[k] && manifest[k].file && manifest[k].file.includes('entry.client')));
const entry = entryKey ? manifest[entryKey] : null;
const scriptFile = entry?.file;

if (!scriptFile) {
  console.warn('[generate-spa-index] No entry.client in manifest');
  process.exit(0);
}

let html = readFileSync(templatePath, 'utf-8');
const scriptTag = `  <script type="module" src="/${scriptFile.replace(/\\/g, '/')}"></script>`;
if (html.includes('</body>') && !html.includes(scriptFile)) {
  html = html.replace('</body>', `${scriptTag}\n</body>`);
}

writeFileSync(outPath, html, 'utf-8');
console.log('[generate-spa-index] Wrote', outPath);
