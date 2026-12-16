// Ten staged screenshots of the built game for this release, in docs/gallery/v<version>/: Jeremy
// leaping and gliding through each of the eight chapters, then with frog legs, and in Mum's heart
// winds. For picking README pictures from. Run before every release.
// Needs playwright: a global install (NODE_PATH=$(npm root -g)) or a local one.
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('..', import.meta.url));
const { version } = JSON.parse(readFileSync(root + 'package.json', 'utf8'));
const out = `${root}docs/gallery/v${version}/`;
mkdirSync(out, { recursive: true });
const url = pathToFileURL(root + 'dist/index.html').href;
const browser = await chromium.launch();

/** A page playing chapter c, level n, with Math.random seeded so the effects repeat. */
async function level(c, n) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.addInitScript(() => {
    let s = 11;
    Math.random = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  });
  await p.goto(url);
  await p.waitForTimeout(300);
  await p.evaluate(([c, n]) => window.jeremy.game.play(c, n), [c, n]);
  await p.waitForTimeout(1500);
  return [ctx, p];
}
const game = (p, fn, arg) => p.evaluate(fn, arg);
const hold = async (p, keys, ms) => { for (const k of keys) await p.keyboard.down(k); await p.waitForTimeout(ms); for (const k of keys) await p.keyboard.up(k); };
const shot = async (p, name) => { await p.screenshot({ path: out + name + '.jpg', type: 'jpeg', quality: 88 }); console.log('  ' + name); };

/** Stands him on canyon i's near rim, jumps out with `charge` ms of power and glides for `ms`. */
async function glide(p, i, charge, ms) {
  const rim = await game(p, (i) => { const T = window.jeremy.game.terrain; return T.platforms.indexOf(T.canyons[Math.min(i, T.canyons.length - 1)].left); }, i);
  await game(p, (r) => window.jeremy.game.teleport(r), rim);
  await p.waitForTimeout(1200);
  await hold(p, ['ArrowRight'], 200);
  await p.keyboard.down('Space'); await p.waitForTimeout(charge); await p.keyboard.up('Space');
  await p.keyboard.down('ArrowUp');
  await p.waitForTimeout(ms);
}
/** Stands him on platform i, aims and charges a hop to the next spike. */
async function aim(p, i, ms) {
  await game(p, (i) => window.jeremy.game.teleport(i), i);
  await p.waitForTimeout(1000);
  await hold(p, ['ArrowRight'], 180);
  await p.keyboard.down('Space'); await p.waitForTimeout(ms);
}

const shots = [
  ['01-alps-leap', 1, 2, (p) => aim(p, 2, 450)],
  ['02-rockies-glide-and-eagle', 2, 6, (p) => glide(p, 0, 900, 1300)],
  ['03-andes-canyon-swirls', 3, 5, (p) => glide(p, 0, 900, 1800)],
  ['04-sahara-pyramids', 4, 4, (p) => aim(p, 1, 500)],
  ['05-zhangjiajie-glide', 5, 4, (p) => glide(p, 0, 800, 1200)],
  ['06-fuji-leap', 6, 3, (p) => aim(p, 2, 400)],
  ['07-antarctica-snow', 7, 6, (p) => glide(p, 0, 900, 1400)],
  ['08-everest-the-last-climb', 8, 8, (p) => aim(p, 1, 450)],
  ['09-tadpoles-frog-legs', 2, 3, async (p) => {
    await game(p, () => { const g = window.jeremy.game; g.give('tadpoles'); g.use(); });
    await p.waitForTimeout(2600);
    await hold(p, ['ArrowRight'], 220);
    await p.keyboard.down('Space'); await p.waitForTimeout(350);
  }],
  ['10-mum-and-the-heart-winds', 5, 3, async (p) => {
    await game(p, () => { const g = window.jeremy.game; g.give('mum'); g.use(); });
    await p.waitForTimeout(4200);
    await glide(p, 0, 700, 1500);
  }],
];
for (const [name, c, n, stage] of shots) {
  const [ctx, p] = await level(c, n);
  await stage(p);
  await shot(p, name);
  await ctx.close();
}
await browser.close();
console.log(`gallery in docs/gallery/v${version}/`);
