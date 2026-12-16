// The game as a Pilot Server package: the built game for the server to serve, and a manifest
// saying what it is. Jeremy is a one-player game (players 1): no simulation runs on the server,
// which signs pilots in and keeps the scoreboard. Writes it unpacked to
// dist/games/<kind>/<version>/ (point a server's PILOT_GAMES at dist/games) and zipped to
// dist/<kind>-<version>.pilot.zip, which a server installs (its admin page, Games).
// Usage: npm run package   (builds the game first)
import { fileURLToPath } from 'node:url';
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { zip } from './ziplib.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const { version } = JSON.parse(readFileSync(root + 'package.json', 'utf8'));
const kind = 'jeremy-mountain-goat';

const manifest = {
  format: 1, // the package format the Pilot Server reads
  kind, title: 'Jeremy the Mountain Goat', version, protocol: 1,
  web: 'web', icon: 'icon.svg',
  // the <meta> the server puts in the page it serves, so the game finds its way back
  serverMeta: 'pilot-server',
  players: 1,
  // pictures a server's arcade page can use as a background (npm run art draws them in art/)
  gallery: 'gallery',
};
const files = [
  ['manifest.json', Buffer.from(JSON.stringify(manifest, null, 2) + '\n')],
  ['web/index.html', readFileSync(root + 'dist/index.html')],
  ['web/icon.svg', readFileSync(root + 'icons/icon.svg')],
  ...readdirSync(root + 'art').filter(f => f.endsWith('.webp')).sort()
    .map(f => ['gallery/' + f, readFileSync(root + 'art/' + f)]),
];
const dir = `dist/games/${kind}/${version}/`;
for (const [name, data] of files) {
  mkdirSync(root + dir + name.replace(/[^/]*$/, ''), { recursive: true });
  writeFileSync(root + dir + name, data);
}
const out = `dist/${kind}-${version}.pilot.zip`;
const z = zip(files);
writeFileSync(root + out, z);
console.log(`${dir}\n${out}  ${(z.length / 1024).toFixed(1)} KB`);
