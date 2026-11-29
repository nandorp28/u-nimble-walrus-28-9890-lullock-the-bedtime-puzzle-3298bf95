// Lullock — the hand-in program (Node 22, standard library only). It copies
// game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts, the
// dossier library the kit ships unchanged. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The caps below are the bounty gate's own: game/ at most 993 files and
// directories and 48 MiB, index.html at most 1 MiB, 3 or 4 screenshots at most
// 256 KiB each, dossier.json at most 1.5 MiB. If buildDossier refuses, this
// program prints every refusal it can find and exits 1, so the problem is
// read locally instead of at submission time.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Every file and directory under `dir`, relative paths, walked in name order. */
function walkTree(dir: string, prefix = ''): { files: string[]; directories: string[] } {
  const files: string[] = [];
  const directories: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const rel = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory()) {
      directories.push(rel);
      const under = walkTree(join(dir, entry.name), rel);
      files.push(...under.files);
      directories.push(...under.directories);
    } else if (entry.isFile()) {
      files.push(rel);
    } else {
      files.push(`!${rel}`);
    }
  }
  return { files, directories };
}

/**
 * Every refusal buildDossier would make of the copied tree, one line each.
 * buildDossier stops at its first refusal; this lists them all at once.
 */
function listRefusals(out: string): string[] {
  const problems: string[] = [];
  const gameDir = join(out, 'game');
  const tree = existsSync(gameDir) ? walkTree(gameDir) : { files: [], directories: [] };
  const gameFiles = tree.files;
  // The gate counts every file and directory under game/, game/ itself included.
  const entries = gameFiles.length + tree.directories.length + 1;
  if (gameFiles.length === 0) problems.push('dossier: game/ is missing or empty');
  if (entries > 993) problems.push(`dossier cap: game/ has ${entries} entries (max 993)`);
  const gameBytes = gameFiles.reduce((sum, f) => sum + lstatSync(join(gameDir, f)).size, 0);
  if (gameBytes > 50331648) problems.push(`dossier cap: game/ is ${gameBytes} bytes (max 50331648)`);
  const index = gameFiles.find((f) => f === 'index.html');
  if (index === undefined) problems.push('dossier: game/index.html is missing');
  else if (lstatSync(join(gameDir, index)).size > 1048576) problems.push('dossier cap: game/index.html is over 1 MiB');
  for (const f of gameFiles) {
    if (f.startsWith('!')) problems.push(`dossier: game/${f.slice(1)} is not a plain file`);
    if (Buffer.byteLength(f) > 1000) problems.push(`dossier cap: game/${f} has a path over 1000 bytes`);
  }
  const shotsDir = join(out, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('dossier: screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
    if (shots.length < 3 || shots.length > 4) problems.push(`dossier cap: screenshots/ has ${shots.length} images (need 3 or 4)`);
    for (const name of shots) {
      if (!/^[A-Za-z0-9._-]{1,128}$/.test(name)) problems.push(`dossier: screenshots/${name} has an invalid name`);
      const bytes = lstatSync(join(shotsDir, name)).size;
      if (bytes > 262144) problems.push(`dossier cap: screenshots/${name} is ${bytes} bytes (max 262144)`);
      const head = readFileSync(join(shotsDir, name)).subarray(0, 3);
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e;
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) problems.push(`dossier: screenshots/${name} is neither PNG nor JPEG`);
    }
  }
  return problems;
}

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
  console.log(`dossier.json written to ${outputDir}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const found = listRefusals(outputDir);
  console.error(`main.ts: no dossier.json written — buildDossier refuses this entry:`);
  for (const line of found) console.error(`  ${line}`);
  console.error(`(buildDossier stopped at: ${err.message})`);
  process.exitCode = 1;
}
