import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readFileSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5173;

// ── Security headers ────────────────────────────────────────────────────────
// Applied to every response. In production Cloudflare adds these too (via
// public/_headers), but having them here covers self-hosted / preview deploys.
app.use((_req, res, next) => {
  // Prevent MIME-type sniffing: browser must respect Content-Type.
  res.setHeader('X-Content-Type-Options', 'nosniff');
  // Disallow embedding in cross-origin frames (clickjacking protection).
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  // Send only origin on cross-origin requests; no URL leakage.
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  // Restrict browser feature APIs not used by this app.
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  next();
});

// React Router v7 outputs to dist/client; static files and index.html live there
const clientDir = join(__dirname, 'dist', 'client');

// Cache-Control for immutable assets (hashed filenames).
app.use('/assets', (_req, res, next) => {
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  next();
});

app.use(express.static(clientDir));

// SPA fallback: serve index.html for document navigation only.
// Never serve index.html for /assets/* — browser expects JS/CSS; returning HTML causes
// "Refused to execute script... MIME type ('text/html') is not a valid JavaScript MIME type".
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/assets/')) {
    return res.status(404).send('Not Found');
  }
  try {
    const indexPath = join(clientDir, 'index.html');
    const indexHtml = readFileSync(indexPath, 'utf-8');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    // index.html must not be cached so browsers always get the latest asset references.
    res.setHeader('Cache-Control', 'no-store');
    res.send(indexHtml);
  } catch (error) {
    console.error('Error serving index.html:', error);
    res.status(500).send('Internal Server Error');
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Serving static files from: ${clientDir}`);
});

