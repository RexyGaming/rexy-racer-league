// Update every game to the latest Rexy Players kit (the shared 1 / 2 player menu and controls).
//
//   node tools/update-players-kit.mjs            copy the kit into every game that uses it
//   node tools/update-players-kit.mjs --check    only report which games are out of date
//
// A game "uses the kit" if its folder has a rexy-players.js. That covers every folder under games/ here, plus the
// game folders being made elsewhere (e.g. C:\Dev\Sandbox\<Game>), which are listed one per line in
// lib/players/kit-users.txt. Each game keeps its own copy so it works standalone, in the arcade, and in the
// offline desktop / mobile builds — this script is what keeps those copies identical.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const kitDir = path.join(root, 'lib', 'players');
const FILES = ['rexy-players.js', 'rexy-arcade-logo.webp'];
const check = process.argv.includes('--check');
const versionOf = f => { try { return /KIT_VERSION = '([^']+)'/.exec(fs.readFileSync(f, 'utf8'))?.[1] || '?'; } catch { return 'none'; } };
const latest = versionOf(path.join(kitDir, 'rexy-players.js'));

const targets = new Set();
for (const d of fs.readdirSync(path.join(root, 'games'), { withFileTypes: true }))
  if (d.isDirectory() && fs.existsSync(path.join(root, 'games', d.name, 'rexy-players.js'))) targets.add(path.join(root, 'games', d.name));
const listFile = path.join(kitDir, 'kit-users.txt');
if (fs.existsSync(listFile))
  for (const line of fs.readFileSync(listFile, 'utf8').split(/\r?\n/)) {
    const t = line.trim(); if (!t || t.startsWith('#')) continue;
    if (fs.existsSync(t)) targets.add(path.resolve(t)); else console.log(`  ! not found, skipped: ${t}`);
  }

console.log(`Rexy Players kit ${latest}`);
if (!targets.size) console.log('  no games use the kit yet');
let stale = 0;
for (const t of targets) {
  const had = versionOf(path.join(t, 'rexy-players.js'));
  const same = FILES.every(f => fs.existsSync(path.join(t, f)) && fs.readFileSync(path.join(t, f)).equals(fs.readFileSync(path.join(kitDir, f))));
  if (same) { console.log(`  ✓ ${t}  (${had})`); continue; }
  stale++;
  if (check) { console.log(`  ✗ ${t}  has ${had}, latest is ${latest}`); continue; }
  for (const f of FILES) fs.copyFileSync(path.join(kitDir, f), path.join(t, f));
  console.log(`  ↻ ${t}  ${had} → ${latest}`);
}
if (check && stale) { console.log(`${stale} game(s) out of date. Run without --check to update them.`); process.exitCode = 1; }
