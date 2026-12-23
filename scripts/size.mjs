/**
 * Reports bundled sizes for the published package entries.
 * @description Bundles src/index.ts with esbuild (minified) and prints raw / gzip / brotli
 * byte counts. Run after `npm run build` or standalone: `node scripts/size.mjs`.
 */
import { buildSync } from 'esbuild';
import { gzipSync, brotliCompressSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = dirname(dirname(fileURLToPath(import.meta.url)));

const entries = [
  ['MikroLit (all languages + themes)', 'src/index.ts'],
  ['core only (engine, no builtins)', 'src/engine.ts']
];

const kb = (bytes) => `${(bytes / 1024).toFixed(2)} kB`;

for (const [label, entry] of entries) {
  const result = buildSync({
    entryPoints: [join(root, entry)],
    bundle: true,
    minify: true,
    write: false,
    format: 'esm',
    target: 'es2020',
    logLevel: 'silent'
  });
  const bytes = result.outputFiles[0].contents;
  console.log(`${label}`);
  console.log(`  raw     ${kb(bytes.length)} (${bytes.length} B)`);
  console.log(`  gzip    ${kb(gzipSync(bytes, { level: 9 }).length)}`);
  console.log(`  brotli  ${kb(brotliCompressSync(bytes).length)}`);
  console.log();
}
