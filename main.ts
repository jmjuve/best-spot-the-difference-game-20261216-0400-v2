// Bramblewick Market — hand-in program (Node 22, standard library only).
//
// The game itself is the static site under game/: index.html plus ES modules
// that paint four market stalls procedurally on canvas, plant seeded
// differences in an enchanted twin, and run the hunt (counter, clock,
// streaks, hints, magnifier lens, WebAudio) with no network request.
// This program copies game/ and screenshots/ beside it into /output and
// writes /output/dossier.json with the vendored make.fun library, which is
// what the judge reads. Outside the grader, MAKEFUN_OUTPUT_DIR stands in
// for /output, e.g.  MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally with:  node serve.ts   then open http://localhost:8080

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, mirrored so a local run refuses exactly what the
// grader would refuse: dossier text, screenshot count/size, game tree size.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyIntoOutput(name: string): void {
  const from = join(repoRoot, name);
  if (!existsSync(from)) throw new Error(`${name}/ is missing beside main.ts`);
  cpSync(from, join(outputDir, name), { recursive: true });
}

/** Quick local sanity report, printed before the dossier is built. */
function describeEntry(): string {
  const countFiles = (dir: string): number =>
    readdirSync(dir, { withFileTypes: true }).reduce(
      (n, e) => n + (e.isDirectory() ? countFiles(join(dir, e.name)) : 1),
      0,
    );
  const shots = readdirSync(join(repoRoot, 'screenshots')).filter((n) => !n.startsWith('.'));
  const shotBytes = shots.map((n) => `${n} ${statSync(join(repoRoot, 'screenshots', n)).size}B`);
  return [
    `Bramblewick Market: ${countFiles(join(repoRoot, 'game'))} game files, ` +
      `${shots.length} screenshots (${shotBytes.join(', ')})`,
  ].join('\n');
}

mkdirSync(outputDir, { recursive: true });
copyIntoOutput('game');
copyIntoOutput('screenshots');
console.log(describeEntry());

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`dossier.json written (${Buffer.byteLength(dossier)} bytes) to ${outputDir}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: dossier refused — ${err.message}`);
    console.error('Fix the named file and run again; the grader keeps its own run output.');
    process.exitCode = 1;
  } else {
    throw err;
  }
}
