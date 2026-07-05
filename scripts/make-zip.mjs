/**
 * Creates a clean ZIP of Blueprint source code using only Node built-ins.
 * No external packages required.
 */
import fs   from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const OUT = '/home/runner/workspace/artifacts/blueprint/public/blueprint-source.zip';
const ROOT = '/home/runner/workspace';

// ── Files / dirs to collect ────────────────────────────────────────────────
const INCLUDE_PATHS = [
  // workspace root
  'package.json',
  'pnpm-workspace.yaml',
  'tsconfig.base.json',
  'replit.md',
  // frontend
  'artifacts/blueprint/package.json',
  'artifacts/blueprint/index.html',
  'artifacts/blueprint/vite.config.ts',
  'artifacts/blueprint/tsconfig.json',
  'artifacts/blueprint/tsconfig.tsbuildinfo',
  'artifacts/blueprint/components.json',
  'artifacts/blueprint/src',
  'artifacts/blueprint/public',
  // backend
  'artifacts/api-server/package.json',
  'artifacts/api-server/tsconfig.json',
  'artifacts/api-server/build.mjs',
  'artifacts/api-server/src',
];

// ── Skip rules ─────────────────────────────────────────────────────────────
const SKIP_FILES = new Set([
  'blueprint-project.tar.gz',
  'blueprint-source.zip',
]);
const SKIP_EXTS = new Set(['.log', '.db', '.map']);

function shouldSkip(filePath) {
  const base = path.basename(filePath);
  const ext  = path.extname(filePath);
  return SKIP_FILES.has(base) || SKIP_EXTS.has(ext);
}

// ── Gather all files recursively ───────────────────────────────────────────
function collectFiles(rel) {
  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs)) return [];
  const stat = fs.statSync(abs);
  if (stat.isFile()) {
    return shouldSkip(abs) ? [] : [{ abs, arc: rel }];
  }
  if (stat.isDirectory()) {
    return fs.readdirSync(abs).flatMap(name =>
      collectFiles(path.join(rel, name))
    );
  }
  return [];
}

const files = INCLUDE_PATHS.flatMap(collectFiles);
console.log(`Collected ${files.length} files`);

// ── ZIP format helpers ─────────────────────────────────────────────────────
function u16le(n) { const b = Buffer.alloc(2); b.writeUInt16LE(n); return b; }
function u32le(n) { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; }

function dosDateTime(d) {
  const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  const time = (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2);
  return { date: date >>> 0, time: time >>> 0 };
}

function crc32(buf) {
  const table = crc32.table || (crc32.table = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let j = 0; j < 8; j++) c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[i] = c;
    }
    return t;
  })());
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// ── Build ZIP ──────────────────────────────────────────────────────────────
const localHeaders = [];   // { buffer, offset }
const centralDirs  = [];
const chunks       = [];
let   offset       = 0;

const now = new Date();
const { date: dosDate, time: dosTime } = dosDateTime(now);

for (const { abs, arc } of files) {
  const raw        = fs.readFileSync(abs);
  const compressed = zlib.deflateRawSync(raw, { level: 6 });
  const useDef     = compressed.length < raw.length;
  const data       = useDef ? compressed : raw;
  const method     = useDef ? 8 : 0;   // DEFLATE or STORED
  const crc        = crc32(raw);
  const nameBytes  = Buffer.from(arc, 'utf8');

  // Local file header
  const lfh = Buffer.concat([
    Buffer.from([0x50,0x4b,0x03,0x04]),  // signature
    u16le(20),                            // version needed
    u16le(0),                             // flags
    u16le(method),
    u16le(dosTime),
    u16le(dosDate),
    u32le(crc),
    u32le(data.length),
    u32le(raw.length),
    u16le(nameBytes.length),
    u16le(0),                             // extra length
    nameBytes,
  ]);

  localHeaders.push({ buffer: Buffer.concat([lfh, data]), offset });

  // Central directory entry
  centralDirs.push(Buffer.concat([
    Buffer.from([0x50,0x4b,0x01,0x02]),  // signature
    u16le(20),                            // version made by
    u16le(20),                            // version needed
    u16le(0),                             // flags
    u16le(method),
    u16le(dosTime),
    u16le(dosDate),
    u32le(crc),
    u32le(data.length),
    u32le(raw.length),
    u16le(nameBytes.length),
    u16le(0),                             // extra length
    u16le(0),                             // comment length
    u16le(0),                             // disk start
    u16le(0),                             // internal attr
    u32le(0),                             // external attr
    u32le(offset),                        // local header offset
    nameBytes,
  ]));

  chunks.push(localHeaders.at(-1).buffer);
  offset += localHeaders.at(-1).buffer.length;
}

const cdOffset = offset;
const cdBuf    = Buffer.concat(centralDirs);
chunks.push(cdBuf);

// End of central directory
const eocd = Buffer.concat([
  Buffer.from([0x50,0x4b,0x05,0x06]),  // signature
  u16le(0),                             // disk number
  u16le(0),                             // disk with CD
  u16le(files.length),
  u16le(files.length),
  u32le(cdBuf.length),
  u32le(cdOffset),
  u16le(0),                             // comment length
]);
chunks.push(eocd);

fs.writeFileSync(OUT, Buffer.concat(chunks));
const size = fs.statSync(OUT).size;
console.log(`ZIP written: ${OUT}`);
console.log(`Size: ${(size / 1024).toFixed(1)} KB (${files.length} files)`);
