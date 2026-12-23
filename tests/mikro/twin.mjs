// The mikro-vs-node twin runner for mikrolit.
//
// Bundles the plain-JS driver (tests/mikro/driver.mjs, which imports
// src/index.ts) with esbuild into one self-contained ESM file and executes it
// under BOTH node and the mikro runtime. The transcripts are byte-diffed;
// any divergence fails the gate.
//
// Usage:  npm run test:mikro
// Env:    MIKRO_BIN — path to the mikro binary (default: ../mikro/build/mikro)
//
// Scratch files land in build/mikro-conformance/ (gitignored via build/).

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const buildDir = join(repoRoot, 'build', 'mikro-conformance');
const mikroBin = process.env.MIKRO_BIN || resolve(repoRoot, '..', 'mikro', 'build', 'mikro');

if (!existsSync(mikroBin)) {
  console.error(`twin: mikro binary not found at "${mikroBin}".`);
  console.error('twin: build it first (make -C ../mikro) or set MIKRO_BIN=/path/to/mikro');
  process.exit(1);
}

const esbuild = join(repoRoot, 'node_modules', '.bin', 'esbuild');
if (!existsSync(esbuild)) {
  console.error('twin: esbuild not found at node_modules/.bin/esbuild — run npm install first');
  process.exit(1);
}

rmSync(buildDir, { recursive: true, force: true });
mkdirSync(buildDir, { recursive: true });

const smokeOut = join(buildDir, 'smoke.mjs');
try {
  execFileSync(
    esbuild,
    [
      'tests/mikro/driver.mjs',
      '--bundle',
      '--format=esm',
      '--platform=neutral',
      '--target=es2020',
      `--outfile=${smokeOut}`
    ],
    { cwd: repoRoot, stdio: ['ignore', 'pipe', 'inherit'] }
  );
} catch {
  console.error('twin: esbuild failed');
  process.exit(1);
}

const engines = [
  { name: 'node', cmd: process.execPath },
  { name: 'mikro', cmd: mikroBin }
];

const outputs = engines.map((engine) => {
  const result = spawnSync(engine.cmd, [smokeOut], {
    cwd: repoRoot,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024
  });
  return {
    name: engine.name,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
    status: result.status
  };
});

const [node, mikro] = outputs;
writeFileSync(join(buildDir, 'node.txt'), node.stdout);
writeFileSync(join(buildDir, 'mikro.txt'), mikro.stdout);

if (node.stdout === mikro.stdout && node.status === 0 && mikro.status === 0) {
  console.log('twin: ok (mikrolit ≡ node under mikro, all samples)');
  process.exit(0);
}

console.error(`twin: DIVERGED (node exit ${node.status}, mikro exit ${mikro.status})`);
const nodeLines = node.stdout.split('\n');
const mikroLines = mikro.stdout.split('\n');
const max = Math.max(nodeLines.length, mikroLines.length);
let shown = 0;
for (let i = 0; i < max && shown < 10; i++) {
  if (nodeLines[i] !== mikroLines[i]) {
    console.error(`  line ${i + 1}:`);
    console.error(`    node : ${JSON.stringify(nodeLines[i])}`);
    console.error(`    mikro: ${JSON.stringify(mikroLines[i])}`);
    shown++;
  }
}
if (mikro.stderr.trim())
  console.error(`  mikro stderr: ${mikro.stderr.trim().split('\n').slice(0, 5).join('\n  ')}`);
process.exit(1);
