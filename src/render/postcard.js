// A postcard of each chapter for the map: its sky, its landmark between the distant ranges,
// and a few of its spikes up close, drawn with the game's own scene and world painters.
import { createScene } from './scene.js';
import { createWorld } from './world.js';
import { mulberry32 } from '../sim/rng.js';

const cards = new Map();

/** A data URL of the chapter's postcard, drawn once and kept. */
export function postcard(ch, w = 320, h = 200) {
  const key = `${ch.id}:${w}x${h}`;
  if (cards.has(key)) return cards.get(key);
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  // just enough of a level for the painters: nothing near, so only the far things are drawn
  const flat = { x0: 0, x1: 10, y: 0, kind: 'summit', group: 0 };
  const T = {
    seed: 7 + ch.id.length * 31, L: 0, base: 0, top: 1, canyons: [], platforms: [flat], finish: flat, trees: [], birds: [],
    surfaceY: () => 0, normalAt: () => [0, 1], snowY: () => 1e9, treeY: () => -1e9, sample: () => -1,
  };
  const view = { x: 0, y: 0, w: 1000 };
  const scene = createScene(T, ch);
  const world = createWorld(T, ch, 1);
  scene.sky(ctx, w, h, view, () => world.far(ctx, w, h, view));
  spikes(ctx, ch, w, h);
  cards.set(key, cv.toDataURL('image/png'));
  return cards.get(key);
}

/** A few of the chapter's spikes in the foreground, in its own rock, capped with its cover. */
function spikes(ctx, ch, w, h) {
  const rnd = mulberry32(ch.id.charCodeAt(0) * 97 + ch.id.length);
  const [r, g, b] = ch.rock, [dr, dg, db] = ch.deep;
  const cap = ch.id === 'sahara' ? ch.cover.dirt : ch.id === 'antarctica' || ch.id === 'everest' || ch.id === 'alps' ? ch.cover.top : ch.cover.grass;
  const n = 4;
  for (let i = 0; i < n; i++) {
    const cx = (i + 0.3 + rnd() * 0.4) * (w / (n - 0.4)) - w * 0.08;
    const top = h * (0.58 + rnd() * 0.22), half = w * (ch.style === 'pillar' ? 0.045 : 0.06 + rnd() * 0.03);
    const lean = (rnd() - 0.5) * half * 0.6;
    const grad = ctx.createLinearGradient(0, top, 0, h);
    grad.addColorStop(0, `rgb(${r},${g},${b})`); grad.addColorStop(1, `rgb(${dr},${dg},${db})`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx - half * 1.5, h);
    // a jagged side up, a flat top, a jagged side down
    for (let k = 1; k <= 4; k++) ctx.lineTo(cx - half * 1.5 + half * 0.5 * k / 4 * 1 + (rnd() - 0.5) * half * 0.3 + lean * k / 4, h - (h - top) * k / 4);
    ctx.lineTo(cx - half + lean, top);
    ctx.lineTo(cx + half + lean, top);
    for (let k = 3; k >= 0; k--) ctx.lineTo(cx + half * 1.5 - half * 0.5 * k / 4 + (rnd() - 0.5) * half * 0.3 + lean * k / 4, h - (h - top) * k / 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = `rgb(${cap[0]},${cap[1]},${cap[2]})`;
    ctx.beginPath();
    ctx.moveTo(cx - half * 1.04 + lean, top + 1);
    ctx.lineTo(cx - half + lean, top - 2);
    ctx.lineTo(cx + half + lean, top - 2);
    ctx.lineTo(cx + half * 1.04 + lean, top + 1);
    for (let k = 0; k <= 6; k++) ctx.lineTo(cx + lean + half * (1 - k / 3), top + 3 + (k % 2) * 3);
    ctx.fill();
  }
}
