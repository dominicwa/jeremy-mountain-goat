// Takes the screenshots in docs/screenshots/ from the built game (run before every release).
// Needs playwright: a global install (NODE_PATH=$(npm root -g)) or a local one.
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('..', import.meta.url));
const out = root + 'docs/screenshots/';
mkdirSync(out, { recursive: true });
const url = pathToFileURL(root + 'dist/index.html').href;
const browser = await chromium.launch();

// a journey that has reached The Sahara, level 3, with none of Mum's photos yet
const journey = { at: 0, slots: [{ unlocked: 3 * 8 + 3, best: {}, scores: {}, run: null, bestRun: 41250, mapAt: 4, mum: 0, at: 1 }, null, null] };

async function page(opts = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 }) {
  const ctx = await browser.newContext(opts);
  const p = await ctx.newPage();
  // the same effects every time: Math.random seeded
  await p.addInitScript((save) => {
    let s = 7;
    Math.random = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    try { localStorage.setItem('jeremy-mountain-goat.progress', JSON.stringify(save)); } catch { /* no storage */ }
  }, journey);
  await p.goto(url);
  await p.waitForTimeout(500);
  return [ctx, p];
}
const game = (p, fn, arg) => p.evaluate(fn, arg);
const hold = async (p, keys, ms) => { for (const k of keys) await p.keyboard.down(k); await p.waitForTimeout(ms); for (const k of keys) await p.keyboard.up(k); };
const jpg = (p, name) => p.screenshot({ path: out + name + '.jpg', type: 'jpeg', quality: 88 });
// the middle of a menu scrolled back to its top
const top = (p) => p.evaluate(() => document.querySelectorAll('*').forEach((e) => { if (e.scrollTop) e.scrollTop = 0; }));

// the menus
{
  const [ctx, p] = await page();
  await p.waitForTimeout(1200);
  await jpg(p, 'title');
  for (const [name, wait] of [['journey', 4500], ['help', 400], ['settings', 400], ['controls', 400]]) {
    await game(p, (n) => window.jeremy.game.show(n), name);
    await p.waitForTimeout(wait);
    await top(p);
    await p.waitForTimeout(100);
    await jpg(p, name);
  }
  await ctx.close();
}

// in the game: aiming a jump, gliding a canyon's swirls, picking a power-up, Mum's photo
{
  const [ctx, p] = await page();
  await game(p, () => window.jeremy.game.play(1, 3));
  await p.waitForTimeout(1500);
  await game(p, () => window.jeremy.game.teleport(2));
  await p.waitForTimeout(1200);
  await hold(p, ['ArrowRight'], 180);
  await p.keyboard.down('Space'); await p.waitForTimeout(450);
  await jpg(p, 'gameplay');
  await p.keyboard.up('Space');
  await p.waitForTimeout(3000);

  const rim = await game(p, () => { const T = window.jeremy.game.terrain; return T.platforms.indexOf(T.canyons[0].left); });
  await game(p, (i) => window.jeremy.game.teleport(i), rim);
  await p.waitForTimeout(1200);
  await hold(p, ['ArrowRight'], 200);
  await p.keyboard.down('Space'); await p.waitForTimeout(900); await p.keyboard.up('Space');
  await p.keyboard.down('ArrowUp');
  await p.waitForTimeout(1400);
  await jpg(p, 'gliding');
  await p.keyboard.up('ArrowUp');

  await game(p, () => window.jeremy.game.play(2, 4));
  await p.waitForTimeout(1500);
  await game(p, () => { const g = window.jeremy.game; g.run.score = 10000; g.show('choice'); });
  await p.waitForTimeout(600);
  await jpg(p, 'power-ups');
  await ctx.close();
}
{
  const [ctx, p] = await page();
  await game(p, () => { const g = window.jeremy.game; g.play(5, 2); });
  await p.waitForTimeout(1500);
  await game(p, () => { const g = window.jeremy.game; g.give('mum'); g.use(); });
  await p.waitForTimeout(1200);
  await jpg(p, 'mum');
  // and another of the photos on its own, for the end of the README: the fourth, Mum on the Edge
  for (let i = 0; i < 3; i++) { await p.waitForTimeout(3000); await game(p, () => { const g = window.jeremy.game; g.give('mum'); g.use(); }); }
  await p.waitForTimeout(1200);
  await p.screenshot({ path: root + 'docs/mum.jpg', type: 'jpeg', quality: 88, clip: { x: 372, y: 76, width: 536, height: 648 } });
  await ctx.close();
}

// a phone in landscape, with the touch controls
{
  const [ctx, p] = await page({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await game(p, () => window.jeremy.game.play(6, 2));
  await p.waitForTimeout(2000);
  await p.touchscreen.tap(422, 195);
  await p.waitForTimeout(800);
  await jpg(p, 'phone');
  await ctx.close();
}

await browser.close();
console.log('screenshots in docs/screenshots/');
