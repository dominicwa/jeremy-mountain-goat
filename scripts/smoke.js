// Plays the built game headless in Chromium: starts level 1, aims and hops a spike, glides a
// canyon, over-jumps into a crevasse, and saves screenshots in shots/. Fails on any page error.
// Needs playwright (a global install works: NODE_PATH=$(npm root -g) npm run smoke).
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('..', import.meta.url));
mkdirSync(root + 'shots', { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto('file://' + root + 'dist/index.html');
await page.waitForTimeout(800);
await page.screenshot({ path: root + 'shots/00-gore-question.png' });
await page.keyboard.press('Enter'); // the first time: gore on
await page.waitForTimeout(300);
await page.screenshot({ path: root + 'shots/01-title.png' });
await page.keyboard.press('Enter');
await page.waitForTimeout(600);
const hold = async (keys, ms) => { for (const k of keys) await page.keyboard.down(k); await page.waitForTimeout(ms); for (const k of keys) await page.keyboard.up(k); };
const game = (fn, arg) => page.evaluate(fn, arg);
const shot = (name) => page.screenshot({ path: root + `shots/${name}.png` });

// walk to the summit's edge and aim
await hold(['KeyD'], 1500);
await hold(['ArrowRight'], 250);
await page.keyboard.down('Space'); await page.waitForTimeout(350);
await shot('02-aim-and-charge');
await page.keyboard.up('Space');
await page.waitForTimeout(250);
await shot('03-leap');
await page.waitForTimeout(1500);
await shot('04-landed');

// the rim of the first canyon: jump out and open up
const rim = await game(() => { const T = window.jeremy.game.terrain; return T.platforms.indexOf(T.canyons[0].left); });
await game((i) => window.jeremy.game.teleport(i), rim);
await page.waitForTimeout(1200);
await shot('05-canyon-rim');
await hold(['ArrowRight'], 200);
await page.keyboard.down('Space'); await page.waitForTimeout(900); await page.keyboard.up('Space');
await page.keyboard.down('ArrowUp');
await page.waitForTimeout(1300);
await shot('06-gliding');
await page.waitForTimeout(1300);
await shot('07-swirls');
await page.keyboard.up('ArrowUp');
await page.waitForTimeout(2500);
await shot('08-after-glide');

// an over-jump between spikes: full power, nearly flat
await game(() => window.jeremy.game.teleport(1));
await page.waitForTimeout(800);
await hold(['ArrowRight'], 400);
await page.keyboard.down('Space'); await page.waitForTimeout(1300); await page.keyboard.up('Space');
await page.waitForTimeout(2600);
await shot('09-over-jump');
await page.waitForTimeout(2500);
await shot('10-aftermath');
await page.keyboard.press('Space');
await page.waitForTimeout(800);
await page.keyboard.down('Tab'); await page.waitForTimeout(1500);
await shot('11-look-ahead');
await page.keyboard.up('Tab');
const state = await game(() => ({ mode: window.jeremy.game.mode, state: window.jeremy.game.goat.state, x: Math.round(window.jeremy.game.goat.x) }));
console.log('state', JSON.stringify(state));
await browser.close();
if (errors.length) { console.error('Errors:\n' + errors.join('\n')); process.exit(1); }
console.log('smoke ok, screenshots in shots/');
