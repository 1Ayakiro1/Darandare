import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readFileSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5173;

// React Router v7 outputs to dist/client; static files and index.html live there
const clientDir = join(__dirname, 'dist', 'client');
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
    res.setHeader('Content-Type', 'text/html');
    res.send(indexHtml);
  } catch (error) {
    console.error('Error serving index.html:', error);
    res.status(500).send('Internal Server Error');
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📦 Serving static files from: ${clientDir}`);
});

