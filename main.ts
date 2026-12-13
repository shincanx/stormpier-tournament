// Stormpier Tournament — hand-in program (Node 22, standard library only).
// The game is the game/ folder beside this file: plain static files a
// desktop browser plays offline. This program copies game/ and
// screenshots/ into the output directory ($MAKEFUN_OUTPUT_DIR, /output in
// the grader) and writes dossier.json there with the vendored make.fun
// library, so the judge reads the same summary the gate rebuilds.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: at most 4 screenshots of 256 KiB, game/ within 993
// entries and 48 MiB, paths within 1000 bytes, dossier text within 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const shots = existsSync(join(here, 'screenshots'))
  ? readdirSync(join(here, 'screenshots')).filter((n) => !n.startsWith('.')).sort()
  : [];
if (shots.length < 3 || shots.length > 4) {
  console.error(`expected 3 or 4 screenshots, found ${shots.length}`);
  process.exitCode = 1;
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`Stormpier Tournament handed in: game/, ${shots.length} screenshots (${shots.join(', ')}), dossier.json`);
} catch (err) {
  console.error(`dossier refused: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
}
