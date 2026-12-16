// Pictures for a Pilot Server's arcade page to use as its background (art/*.webp, put in the
// package's gallery/ by npm run package): each chapter's mountains as the game draws them, with
// Jeremy standing on a spike, and no menus or scores. 1920 by 1080, to read well behind cards.
// Run when the art changes, and commit art/.
// Needs playwright: a global install (NODE_PATH=$(npm root -g)) or a local one.
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('..', import.meta.url));
const out = root + 'art/';
mkdirSync(out, { recursive: true });
execSync('node scripts/build.js', { cwd: root, stdio: 'inherit' });

// [file, chapter, level, platform he stands on]
const PICTURES = [
  ['alps', 1, 2, 2],
  ['rockies', 2, 3, 3],
  ['andes', 3, 2, 2],
  ['sahara', 4, 3, 2],
  ['zhangjiajie', 5, 2, 3],
  ['fuji', 6, 2, 2],
  ['antarctica', 7, 3, 2],
  ['everest', 8, 4, 3],
];

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.2 });
const page = await ctx.newPage();
await page.addInitScript(() => {
  let s = 7;
  Math.random = () => ((s = (s * 16807) % 2147483647) / 2147483647);
});
await page.goto(pathToFileURL(root + 'dist/index.html').href);
// no menus, no touch controls: just the mountains
await page.addStyleTag({ content: '.menu, .card, .overlay, .touch, #touch { display: none !important; }' });
await page.waitForTimeout(400);
for (const [name, c, n, at] of PICTURES) {
  await page.evaluate(([c, n, at]) => { const g = window.jeremy.game; g.play(c, n); g.teleport(at); g.show('title'); }, [c, n, at]);
  await page.waitForTimeout(2500); // the camera settles, the weather gets going
  const url = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/webp', 0.86));
  writeFileSync(out + name + '.webp', Buffer.from(url.split(',')[1], 'base64'));
  console.log('  art/' + name + '.webp');
}
await browser.close();
