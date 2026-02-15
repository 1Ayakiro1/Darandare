/**
 * Generates a valid 32x32 RGBA PNG for Tauri (1024 pixels).
 * Uses only Node built-ins: fs, zlib, Buffer.
 * Node 18+ for zlib.crc32.
 */
const fs = require('fs');
const zlib = require('zlib');
const path = require('path');

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE((data || []).length, 0);
  const chunk = Buffer.concat([
    len,
    Buffer.from(type),
    data || Buffer.alloc(0),
  ]);
  const crc = Buffer.alloc(4);
  const crcVal = typeof zlib.crc32 === 'function'
    ? (zlib.crc32(chunk.slice(4)) >>> 0)
    : crc32(chunk.slice(4));
  crc.writeUInt32BE(crcVal, 0);
  return Buffer.concat([chunk, crc]);
}

function crc32(buf) {
  let c = 0 ^ -1;
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let v = n;
    for (let k = 0; k < 8; k++) v = (v & 1) ? (0xedb88320 ^ (v >>> 1)) : (v >>> 1);
    table[n] = v >>> 0;
  }
  for (let i = 0; i < buf.length; i++) {
    c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ -1) >>> 0;
}

const SIZE = parseInt(process.env.SIZE || '32', 10);
const W = SIZE;
const H = SIZE;

function writePng(width, height, outPath) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const rowLen = 1 + width * 4;
  const raw = Buffer.alloc(rowLen * height);
  for (let y = 0; y < height; y++) {
    raw[y * rowLen] = 0;
    for (let x = 0; x < width; x++) {
      const i = y * rowLen + 1 + x * 4;
      raw[i] = 0x40;
      raw[i + 1] = 0x60;
      raw[i + 2] = 0x90;
      raw[i + 3] = 0xff;
    }
  }

  // PNG IDAT is zlib-wrapped deflate (RFC 1950), not raw deflate.
  const idat = zlib.deflateSync(raw, { level: 9 });
  const out = Buffer.concat([
    PNG_SIGNATURE,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
  fs.writeFileSync(outPath, out);
  return out.length;
}

const iconsDir = path.join(__dirname, '..', 'icons');
if (!fs.existsSync(iconsDir)) fs.mkdirSync(iconsDir, { recursive: true });

// Always write 32x32 icon.png for backward compat
const size32 = writePng(32, 32, path.join(iconsDir, 'icon.png'));
console.log('Written 32x32 to src-tauri/icons/icon.png', size32, 'bytes');

// If SIZE=1024, write icon-source.png for `tauri icon` and tell user to run it
if (SIZE >= 1024) {
  const size1024 = writePng(1024, 1024, path.join(iconsDir, 'icon-source.png'));
  console.log('Written 1024x1024 to src-tauri/icons/icon-source.png', size1024, 'bytes');
  console.log('Run from repo root: npx tauri icon src-tauri/icons/icon-source.png');
}
