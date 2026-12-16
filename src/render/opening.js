// The opening, before a new journey: a scene played once, with its three songs (`picnic`,
// `river` and `herd` in songs.js; `song` says which is wanted now).
//
// A baby Jeremy and his Mum have a picnic in a sunny field. She's busy with the food; he spots
// a butterfly and chases it, hopping and frolicking, closer and closer to the river, and falls
// in. Her face! She runs, but the current takes him, bleating, and she cries. Down the river he
// goes, struggling, until a rock knocks him out, and all goes black. Then his eyes open, a slit
// at a time: cows, looking down at him, some bored, some puzzled. He grows up with the herd,
// walking up into the mountains; he looks at Mum's photo and dreams of finding her. It Begins…
//
// Everything is drawn here, in code. Each shot has its own camera; the world is y down.
import { drawHead } from '../ui/logohead.js';
import { drawMumFigure, drawMumPhoto } from './mum.js';
import { drawCritter } from './critters.js';
import { heart } from './scene.js';
import { drawGoat, mix } from './finale.js';

export const OPENING_TIME = 100;
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const ramp = (t, a, b) => ease((t - a) / (b - a));

// the shots, by when they start
const T = {
  chase: 9, fall: 22.5, gasp: 23, run: 26, cry: 32, river: 36, rock: 47.5, dark: 48.5, black: 51,
  wake: 54, cows: 61, grow: 67, grow2: 72, grow3: 77, photo: 82, dream: 87, title: 93,
};
const BANK = 820; // where the field ends and the river begins
const POSE = { a: 0, look: [0, 0], blink: 0, open: 0, mw: 1, mh: 1, roll: 0, bow: 0, sway: 0, ear: 0, smile: 0 };

// the lamb's chase: hops from the blanket to the river bank, [start, x, height]
const HOPS = [[9.6, 70, 18], [10.3, 120, 14], [11.0, 170, 26], [11.9, 230, 12], [12.5, 280, 30], [13.6, 300, 0], [14.4, 350, 16], [15.1, 410, 34],
  [16.0, 470, 14], [16.6, 520, 22], [17.4, 580, 40], [18.4, 630, 14], [19.0, 680, 20], [19.7, 735, 28], [20.6, 775, 12], [21.2, 805, 16]];
const HOP_TIME = 0.6;

/** The lamb in the field: where he is and how he's standing. */
function lambAt(t) {
  if (t < T.chase - 1) return { x: 30, y: 0, legs: 'crouch' };
  if (t < HOPS[0][0]) return { x: 30 + 40 * ramp(t, T.chase - 1, HOPS[0][0]), y: 0, legs: t < T.chase ? 'crouch' : 'walk', phase: t * 12 };
  let prev = 70 - 40;
  for (let i = 0; i < HOPS.length; i++) {
    const [at, x, h] = HOPS[i];
    const from = i ? HOPS[i - 1][1] : prev;
    if (t < at) return { x: from, y: 0, legs: 'stand' };
    if (t < at + HOP_TIME) {
      const k = (t - at) / HOP_TIME;
      // a twirl on the biggest hops, kicking up his heels
      return { x: lerp(from, x, k), y: -Math.sin(k * Math.PI) * h, legs: 'air', spin: h >= 30 ? k * TAU : 0 };
    }
    prev = x;
  }
  // at the edge: teetering, then in
  if (t < T.fall) return { x: 805 + 10 * ramp(t, 21.8, 22.3), y: 0, legs: 'stand', wobble: Math.sin(t * 30) * 0.25 * ramp(t, 21.8, 22.1) };
  const k = clamp((t - T.fall) / 0.5);
  return { x: lerp(815, 860, k), y: lerp(0, 34, k * k), legs: 'air', spin: k * 1.4 };
}

/** A butterfly, wings beating (t), facing right if dir > 0. */
function butterfly(ctx, x, y, s, t, col, dir = 1) {
  const flap = 0.25 + 0.75 * Math.abs(Math.sin(t * 14));
  ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s);
  ctx.fillStyle = col;
  for (const [wx, wy, rx, ry] of [[-3.2, -2.6, 3.6, 3], [-2.4, 2, 2.6, 2.1]]) {
    ctx.beginPath(); ctx.ellipse(wx * flap, wy, rx * flap, ry, 0.3, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(-3 * flap, -2.8, 1 * flap, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#2a2622'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(-2, 1.5); ctx.lineTo(2.5, -1.5); ctx.stroke();
  ctx.lineWidth = 0.4; ctx.beginPath(); ctx.moveTo(2.5, -1.5); ctx.quadraticCurveTo(4, -4, 3, -5); ctx.moveTo(2.5, -1.5); ctx.quadraticCurveTo(5, -3, 5, -4.5); ctx.stroke();
  ctx.restore();
}

/** The butterfly he chases, in the field. */
function bflyAt(t) {
  if (t < 4) return [-120 + t * 30 + Math.sin(t * 2) * 30, -60 + Math.sin(t * 1.3) * 20];
  if (t < T.chase) { const k = ramp(t, 4, 7); return [lerp(0, 52, k) + Math.sin(t * 2.2) * 12 * (1 - k * 0.6), lerp(-60, -32, k) + Math.sin(t * 3.1) * 6]; }
  const x = Math.min(1000, 90 + (t - T.chase) * 58) + Math.sin(t * 1.7) * 25;
  return [x, -40 - Math.abs(Math.sin(t * 1.9)) * 35];
}

/** A cow's face, from below and in front (y up from its chin): mood 'meh', 'frown' or 'curious'. */
function cowFace(ctx, x, y, s, rot, mood, t, k) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  if (mood === 'curious') ctx.rotate(Math.sin(t * 1.3 + k) * 0.18);
  const chew = mood === 'meh' ? Math.sin(t * 5 + k) * 1.2 : 0;
  // the neck, out past the edge of the picture
  ctx.fillStyle = '#e9e3d6'; ctx.fillRect(-11, -60, 22, 40);
  // ears and horns
  ctx.fillStyle = '#e7dcc0';
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 8, -34); ctx.quadraticCurveTo(sd * 16, -44, sd * 13, -50); ctx.quadraticCurveTo(sd * 11, -42, sd * 5, -37); ctx.fill(); }
  ctx.fillStyle = '#f0ebe0';
  for (const sd of [-1, 1]) { ctx.save(); ctx.translate(sd * 15, -30); ctx.rotate(sd * (0.5 + (mood === 'curious' ? Math.sin(t * 4 + k) * 0.2 : 0))); ctx.beginPath(); ctx.ellipse(sd * 6, 0, 9, 4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#eda3a8'; ctx.beginPath(); ctx.ellipse(sd * 6, 0, 6, 2.2, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#f0ebe0'; ctx.restore(); }
  // the head, with brown patches
  ctx.fillStyle = '#f4f1ea'; ctx.beginPath(); ctx.ellipse(0, -22, 16, 20, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#8a4b26'; ctx.beginPath(); ctx.ellipse(k % 2 ? 8 : -8, -32, 7, 8, 0.4, 0, TAU); ctx.fill();
  if (k % 3 === 0) { ctx.beginPath(); ctx.ellipse(-9, -16, 5, 6, -0.3, 0, TAU); ctx.fill(); }
  // eyes: bored and half shut, frowning under a heavy brow, or wide
  for (const sd of [-1, 1]) {
    const ex = sd * 7.5, ey = -25;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ex, ey, 3.6, mood === 'curious' ? 4.4 : 3.6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1b1715'; ctx.beginPath(); ctx.arc(ex + Math.sin(t * 0.7 + k) * 0.8, ey + 1, mood === 'curious' ? 2.4 : 2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e9e3d6';
    if (mood === 'meh') { ctx.beginPath(); ctx.ellipse(ex, ey, 3.8, 3.8, 0, Math.PI, TAU); ctx.fill(); ctx.strokeStyle = '#6d5f4c'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(ex - 3.8, ey - 0.2); ctx.lineTo(ex + 3.8, ey - 0.2); ctx.stroke(); }
    if (mood === 'frown') {
      ctx.save(); ctx.beginPath(); ctx.ellipse(ex, ey, 3.8, 3.8, 0, 0, TAU); ctx.clip();
      ctx.beginPath(); ctx.moveTo(ex - 4.2, ey - 4.6); ctx.lineTo(ex + 4.2, ey - 4.6); ctx.lineTo(ex + 4.2 * -sd, ey - 4.6 + 4.2); ctx.closePath(); ctx.fill(); ctx.restore();
      ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(ex - 4.5 * sd, ey - 5.8); ctx.lineTo(ex + 3.8 * sd, ey - 2.4); ctx.stroke();
    }
  }
  // the big pink muzzle, chewing
  ctx.fillStyle = '#eda3a8'; ctx.beginPath(); ctx.ellipse(chew * 0.6, -6, 13, 9, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#7a4a4a'; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * 5 + chew * 0.6, -8, 2, 2.6, sd * 0.3, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = '#7a4a4a'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.moveTo(-6 + chew, -1.5); ctx.quadraticCurveTo(chew, mood === 'frown' ? -3 : -0.5, 6 + chew, -1.5); ctx.stroke();
  ctx.restore();
}

/** A plain sky, top to bottom. */
function sky(ctx, W, H, top, bot) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top); g.addColorStop(1, bot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
/** Rolling hills or mountains behind, moving with the camera by p (a fraction of it). */
function range(ctx, W, H, cam, p, col, base, amp, seed, sharp = 0) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = -20; x <= W + 20; x += 12) {
    const wx = (x - W / 2) / (cam.z * p) + cam.cx;
    let h = 0.55 + 0.45 * Math.sin(wx / 520 + seed) * Math.sin(wx / 230 + seed * 2);
    if (sharp) h += sharp * (1 - Math.abs(((wx / 300 + seed) % 2 + 2) % 2 - 1) * 2) * 0.5;
    ctx.lineTo(x, (base - amp * h - cam.cy) * cam.z * p + H / 2);
  }
  ctx.lineTo(W + 20, H); ctx.fill();
}
function camera(W, H, cx, cy, vh) {
  const z = H / vh;
  return { cx, cy, z, sx: (x) => (x - cx) * z + W / 2, sy: (y) => (y - cy) * z + H / 2 };
}
function tree(ctx, C, x, y, s, leaf = '#3f8f3a', light = '#58a84a') {
  ctx.fillStyle = '#6b4a2b'; ctx.fillRect(C.sx(x - 5 * s), C.sy(y - 60 * s), 10 * s * C.z, 60 * s * C.z);
  ctx.fillStyle = leaf; ctx.beginPath(); ctx.arc(C.sx(x), C.sy(y - 75 * s), 36 * s * C.z, 0, TAU); ctx.fill();
  ctx.fillStyle = light; ctx.beginPath(); ctx.arc(C.sx(x - 10 * s), C.sy(y - 85 * s), 22 * s * C.z, 0, TAU); ctx.fill();
}
/** A thought bubble's cloud: a ring of circles round (x, y), r across. */
function cloud(ctx, x, y, r, fill) {
  ctx.fillStyle = fill; ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = i * TAU / 10; ctx.moveTo(x + Math.cos(a) * r * 0.82 + r * 0.26, y + Math.sin(a) * r * 0.62); ctx.arc(x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.62, r * 0.26, 0, TAU); }
  ctx.ellipse(x, y, r * 0.86, r * 0.66, 0, 0, TAU); ctx.fill();
}

export function createOpening() {
  let t = 0, done = false;
  const events = [];
  const said = new Set();
  const once = (key, fn) => { if (!said.has(key)) { said.add(key); fn(); } };
  const parts = []; // splashes, tears and hearts, in screen units of the shot they're in

  // the sounds, for the game to play
  const CUES = [
    [5.2, { type: 'bleat', kind: 'lamb' }], [9.2, { type: 'bleat', kind: 'lamb' }], [12.5, { type: 'bleat', kind: 'lamb' }], [15.1, { type: 'bleat', kind: 'lamb' }],
    [17.4, { type: 'bleat', kind: 'lamb' }], [21.9, { type: 'bleat', kind: 'uhoh' }], [22.6, { type: 'splash', k: 0.9 }], [23.4, { type: 'bleat', kind: 'mum' }],
    [27.5, { type: 'bleat', kind: 'help' }], [29.6, { type: 'bleat', kind: 'mum' }], [30.6, { type: 'bleat', kind: 'help' }], [33, { type: 'bleat', kind: 'mum' }],
    [37.5, { type: 'splash', k: 0.5 }], [38.5, { type: 'bleat', kind: 'help' }], [40.5, { type: 'splash', k: 0.6 }], [42, { type: 'bleat', kind: 'help' }],
    [44, { type: 'splash', k: 0.5 }], [45.4, { type: 'bleat', kind: 'help' }], [47.5, { type: 'thud', k: 0.8 }], [62.5, { type: 'bleat', kind: 'moo' }],
    [65, { type: 'bleat', kind: 'moo' }], [68, { type: 'bleat', kind: 'lamb' }], [76, { type: 'bleat', kind: 'moo' }], [84.5, { type: 'chime' }], [89, { type: 'chime' }],
  ];
  for (let i = 0; i < 16; i++) { const at = HOPS[i][0] + HOP_TIME; if (at < 21.5) CUES.push([at, { type: 'hoof', k: 0.25 }]); }

  function step(dt) {
    if (done) return;
    t += dt;
    if (t >= OPENING_TIME) done = true;
    for (const [at, ev] of CUES) if (t >= at && t - at < 1) once('ev' + at, () => events.push(ev));
    for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; p.life -= dt; }
    for (let i = parts.length - 1; i >= 0; i--) if (parts[i].life <= 0) parts.splice(i, 1);
  }

  // ---- the field: the picnic, the chase, the fall, Mum running, Mum crying ----
  function field(ctx, W, H, C, now, { mumX = -95, mumRun = 0, mumReach = 0, lambOn = true, lambWater = null } = {}) {
    sky(ctx, W, H, '#5fb3ee', '#dff2ff');
    // the sun and its rays
    ctx.save(); ctx.translate(W * 0.16, H * 0.14); ctx.rotate(now * 0.05);
    ctx.fillStyle = 'rgba(255,245,190,0.22)';
    for (let i = 0; i < 12; i++) { ctx.rotate(TAU / 12); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(H * 0.9, -H * 0.06); ctx.lineTo(H * 0.9, H * 0.06); ctx.fill(); }
    ctx.fillStyle = '#fff4c2'; ctx.beginPath(); ctx.arc(0, 0, H * 0.07, 0, TAU); ctx.fill();
    ctx.restore();
    // clouds drifting
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 4; i++) {
      const x = ((now * 8 + i * W * 0.37 - C.cx * C.z * 0.1) % (W * 1.3) + W * 1.3) % (W * 1.3) - W * 0.15, y = H * (0.1 + 0.07 * (i % 2));
      for (const [dx, dy, r] of [[0, 0, 0.05], [0.04, -0.02, 0.06], [0.09, 0, 0.045]]) { ctx.beginPath(); ctx.arc(x + dx * H, y + dy * H, r * H, 0, TAU); ctx.fill(); }
    }
    range(ctx, W, H, C, 0.25, '#9fc7a8', 700, 600, 1);
    range(ctx, W, H, C, 0.45, '#82b86e', 500, 300, 3);
    for (const [x, s] of [[-330, 1.1], [-190, 0.8], [520, 1], [1280, 1.2], [1480, 0.9]]) tree(ctx, C, x, 0, s);
    // the meadow
    ctx.fillStyle = '#76c05a'; ctx.fillRect(C.sx(-3000), C.sy(0), C.sx(BANK) - C.sx(-3000), H);
    ctx.fillStyle = '#69b04f'; ctx.fillRect(C.sx(-3000), C.sy(0), C.sx(BANK) - C.sx(-3000), 6 * C.z);
    for (let i = 0; i < 90; i++) {
      const x = -600 + ((i * 97) % 1400), y = 4 + ((i * 13) % 40);
      if (x > BANK - 10) continue;
      ctx.fillStyle = ['#ff6f91', '#ffd84d', '#ffffff', '#9f7aea'][i % 4];
      ctx.beginPath(); ctx.arc(C.sx(x), C.sy(y), Math.max(1, 3 * C.z), 0, TAU); ctx.fill();
    }
    // the river: the bank dropping to the water, the water rushing away to the right
    ctx.fillStyle = '#8a6d4a'; ctx.beginPath(); ctx.moveTo(C.sx(BANK), C.sy(0)); ctx.lineTo(C.sx(BANK + 18), C.sy(26)); ctx.lineTo(C.sx(BANK + 18), H); ctx.lineTo(C.sx(BANK), H); ctx.fill();
    const wy = C.sy(26);
    const water = ctx.createLinearGradient(0, wy, 0, H);
    water.addColorStop(0, '#4fa3d8'); water.addColorStop(1, '#2a6f9e');
    ctx.fillStyle = water; ctx.fillRect(C.sx(BANK + 18), wy, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = Math.max(1, 2.5 * C.z);
    for (let i = 0; i < 18; i++) {
      const x = BANK + 30 + (((now * 120 + i * 83) % 1400)), y = 30 + (i % 4) * 16;
      ctx.beginPath(); ctx.moveTo(C.sx(x), C.sy(y)); ctx.quadraticCurveTo(C.sx(x + 12), C.sy(y - 4), C.sx(x + 26), C.sy(y)); ctx.stroke();
    }
    // the picnic: a checked blanket, a basket, sandwiches, apples and a teapot
    {
      const bx = -110, bw = 190;
      ctx.save(); ctx.translate(C.sx(bx), C.sy(2)); ctx.scale(C.z, C.z * 0.35);
      for (let i = 0; i < 10; i++) for (let j = 0; j < 4; j++) { ctx.fillStyle = (i + j) % 2 ? '#e2483d' : '#fff7ef'; ctx.fillRect(i * bw / 10, j * 14, bw / 10, 14); }
      ctx.restore();
      const p = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(C.sx(x), C.sy(y), w * C.z, h * C.z); };
      p(-60, -18, 36, 18, '#b07a3c'); p(-62, -20, 40, 4, '#8a5a2a');
      ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = Math.max(1, 3 * C.z); ctx.beginPath(); ctx.arc(C.sx(-42), C.sy(-20), 14 * C.z, Math.PI, TAU); ctx.stroke();
      for (const [x, c] of [[-14, '#e33b3b'], [-6, '#7cc242'], [2, '#e33b3b']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(C.sx(x), C.sy(-3), 4 * C.z, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#f5deb3'; ctx.beginPath(); ctx.moveTo(C.sx(10), C.sy(0)); ctx.lineTo(C.sx(26), C.sy(0)); ctx.lineTo(C.sx(18), C.sy(-10)); ctx.fill();
      ctx.fillStyle = '#7cc8e8'; ctx.beginPath(); ctx.ellipse(C.sx(-84), C.sy(-8), 9 * C.z, 8 * C.z, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#7cc8e8'; ctx.beginPath(); ctx.moveTo(C.sx(-76), C.sy(-8)); ctx.lineTo(C.sx(-68), C.sy(-14)); ctx.stroke();
    }
    // the butterflies: a few drifting about, and his
    for (let i = 0; i < 6; i++) {
      const x = -300 + i * 230 + Math.sin(now * 0.6 + i * 2) * 60, y = -70 - 30 * Math.sin(now * 0.9 + i) - (i % 3) * 25;
      butterfly(ctx, C.sx(x), C.sy(y), 1.4 * C.z, now + i, ['#ffd84d', '#9fd3f5', '#ff9fc6', '#c49bff', '#ffb35c', '#ffffff'][i], Math.cos(now * 0.6 + i * 2) > 0 ? 1 : -1);
    }
    if (t < T.run + 2) { const [x, y] = bflyAt(t); butterfly(ctx, C.sx(x), C.sy(y), 2 * C.z, now * 1.2, '#ff7a2f', 1); }
    // Mum: busy with the food; then running; then at the bank, reaching
    {
      const bob = mumRun ? Math.abs(Math.sin(now * 9)) * 6 : 0;
      ctx.save(); ctx.translate(C.sx(mumX), C.sy(-bob)); ctx.scale(C.z * 0.8, C.z * 0.8); ctx.translate(-50, -89);
      const busy = !mumRun && !mumReach ? 0.35 + 0.25 * Math.sin(now * 4) : mumReach;
      drawMumFigure(ctx, { hold: 'reach', reach: busy, lean: mumRun ? 0.22 : mumReach ? 0.12 : 0.2, kick: mumRun ? Math.max(0, Math.sin(now * 9)) * 1.1 : 0 }, now);
      ctx.restore();
    }
    // Jeremy, a lamb
    if (lambOn) {
      const L = lambAt(t);
      const P = { ...POSE, a: 0, look: [1, 0.3] };
      if (t > 4.5 && t < T.chase) { const [bx, by] = bflyAt(t); P.look = [clamp((bx - L.x - 14) / 30, -1, 1), clamp((-by - 30) / 30, -1, 1)]; P.a = t > 5 && t < 7 ? 0.3 : 0; P.open = t > 5.1 && t < 5.6 ? 0.5 : 0; }
      if (t >= T.chase && t < 21.6) { P.open = 0.35 + 0.15 * Math.sin(now * 8); P.mw = 0.7; P.smile = 1; }
      if (t > 21.6) { P.open = 0.6; P.widen = 1; P.look = [0.5, -1]; }
      ctx.save(); ctx.translate(C.sx(L.x), C.sy(L.y)); ctx.scale(C.z * 0.62, C.z * 0.62);
      if (L.spin) { ctx.translate(0, -18); ctx.rotate(L.spin); ctx.translate(0, 18); }
      if (L.wobble) ctx.rotate(L.wobble);
      drawGoat(ctx, { legs: L.legs, phase: L.phase || 0, t: now, headScale: 1.45 }, P);
      ctx.restore();
    }
    if (lambWater) lambWater(C);
  }

  /** The lamb in the water: head and hooves above the waves, bleating. */
  function lambSwimming(ctx, C, x, y, now, s, P) {
    ctx.save(); ctx.translate(C.sx(x), C.sy(y)); ctx.scale(C.z * s, C.z * s);
    ctx.rotate(Math.sin(now * 3) * 0.25);
    // a hoof waving out of the water
    ctx.strokeStyle = '#a39a8a'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(4, -4); ctx.lineTo(12 + Math.sin(now * 7) * 4, -16 - Math.abs(Math.sin(now * 7)) * 6); ctx.stroke();
    ctx.save(); ctx.translate(10, -14); ctx.scale(1.45 * 0.95, -1.45 * 0.95); drawHead(ctx, P); ctx.restore();
    ctx.restore();
  }

  function draw(ctx, W, H) {
    const now = performance.now() / 1000;
    ctx.save();
    if (t < T.gasp) {
      // the picnic, then following him
      const L = lambAt(t);
      const C = t < T.chase ? camera(W, H, lerp(-30, -5, ramp(t, 4, T.chase)), -40, 150) : camera(W, H, Math.min(L.x + 30, 850), -42, lerp(150, 175, ramp(t, T.chase, 14)));
      field(ctx, W, H, C, now);
      if (t > T.fall) {
        once('splash1', () => { for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.8; parts.push({ kind: 'drop', world: 1, x: 860, y: 26, vx: Math.cos(a) * (80 + Math.random() * 120), vy: Math.sin(a) * (120 + Math.random() * 160), g: 500, life: 1.2, s: 2 + Math.random() * 3 }); } });
        drawParts(ctx, C);
      }
    } else if (t < T.run) {
      // her face: the shock of it
      sky(ctx, W, H, '#8fc9ee', '#b9e3a0');
      const k = ramp(t, T.gasp, T.gasp + 0.6), shake = (1 - ramp(t, 24.2, 25.5)) * 0.18;
      const s = Math.min(W, H) / 26 * lerp(0.9, 1.25, ramp(t, T.gasp, T.run));
      ctx.translate(W / 2 + Math.sin(now * 63) * shake * s, H * 0.56 + Math.cos(now * 57) * shake * s * 0.6);
      ctx.scale(s, -s);
      drawHead(ctx, { ...POSE, a: Math.PI / 2 * 0.96, look: [0.6, -0.2], widen: k, open: 0.3 + 0.6 * k, mw: 0.85, mh: 1.3, sway: Math.sin(now * 20) * shake * 4 }, true);
    } else if (t < T.cry) {
      // she runs to the bank; the river has him
      const k = ramp(t, T.run, 29.5);
      const lx = lerp(870, 1260, clamp((t - T.run) / (T.cry - T.run))), ly = 34 + Math.sin(now * 2.6) * 4;
      const mx = lerp(-95, BANK - 22, k);
      const C = camera(W, H, (mx + lx) / 2, -30, Math.max(200, (lx - mx + 180) / (W / H)));
      field(ctx, W, H, C, now, {
        mumX: mx, mumRun: k < 1 ? 1 : 0, mumReach: k >= 1 ? 1 : 0, lambOn: false,
        lambWater: (C2) => lambSwimming(ctx, C2, lx, ly, now, 0.85, { ...POSE, a: 0.6, look: [-1, 0.6], open: 0.5 + 0.4 * Math.abs(Math.sin(now * 3)), mw: 0.8, mh: 1.2, widen: 1 }),
      });
      // the water lapping round him
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = Math.max(1, 2 * C.z);
      ctx.beginPath(); for (let x = -22; x <= 22; x += 4) { const yy = C.sy(ly + 1 + Math.sin(x / 5 + now * 6) * 1.5); x === -22 ? ctx.moveTo(C.sx(lx + x), yy) : ctx.lineTo(C.sx(lx + x), yy); } ctx.stroke();
    } else if (t < T.river) {
      // she cries
      sky(ctx, W, H, '#7fb4dc', '#d2e9f5');
      ctx.fillStyle = '#4fa3d8'; ctx.fillRect(0, H * 0.62, W, H);
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2;
      for (let i = 0; i < 12; i++) { const x = ((now * 90 + i * 110) % (W + 100)) - 50, y = H * (0.66 + (i % 4) * 0.08); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 15, y - 5, x + 30, y); ctx.stroke(); }
      ctx.fillStyle = '#76c05a'; ctx.beginPath(); ctx.moveTo(0, H * 0.55); ctx.lineTo(W * 0.62, H * 0.6); ctx.lineTo(W * 0.66, H); ctx.lineTo(0, H); ctx.fill();
      const s = Math.min(W, H) / 24;
      ctx.translate(W * 0.36, H * 0.5 + Math.sin(now * 5) * s * 0.06); ctx.scale(s, -s);
      drawHead(ctx, { ...POSE, a: 0.35, look: [1, -0.4], blink: 0.35, tear: 1, cry: t - T.cry, open: 0.18 + 0.12 * Math.abs(Math.sin(now * 4)), mw: 1.1, mh: 0.6, bow: 0.1 }, true);
    } else if (t < T.black) {
      // down the river: rapids, rocks rushing by, the rock
      const C = camera(W, H, 0, -10, 100);
      const dark = ramp(t, T.rock, T.black - 0.4);
      sky(ctx, W, H, mix('#6d93b5', '#1d2836', dark), mix('#b8cfdc', '#2a3440', dark));
      const scroll = (t - T.river) * 220;
      // trees on the far bank racing by
      for (let i = 0; i < 14; i++) {
        const x = ((i * 90 - scroll * 0.5) % 1260 + 1260) % 1260 - 630;
        ctx.fillStyle = mix('#2f6b3a', '#141c1a', dark);
        ctx.beginPath(); ctx.moveTo(C.sx(x), C.sy(-90 - (i % 3) * 20)); ctx.lineTo(C.sx(x + 30), C.sy(-10)); ctx.lineTo(C.sx(x - 30), C.sy(-10)); ctx.fill();
      }
      ctx.fillStyle = mix('#5a7a4a', '#151d18', dark); ctx.fillRect(0, C.sy(-12), W, 14 * C.z);
      // the water
      const water = ctx.createLinearGradient(0, C.sy(0), 0, H);
      water.addColorStop(0, mix('#3f8fc4', '#18303f', dark)); water.addColorStop(1, mix('#1f5a82', '#0c1820', dark));
      ctx.fillStyle = water; ctx.fillRect(0, C.sy(0), W, H);
      // rocks rushing past, and the one that gets him
      const rocks = [[180, 18, 22], [520, 10, 16], [860, 22, 26], [1190, 14, 18]];
      for (const [rx, ry, rr] of rocks) {
        const x = ((rx - scroll) % 1400 + 1400) % 1400 - 700;
        ctx.fillStyle = mix('#6e6a64', '#202020', dark); ctx.beginPath(); ctx.ellipse(C.sx(x), C.sy(ry), rr * C.z, rr * 0.6 * C.z, 0, Math.PI, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.ellipse(C.sx(x + rr), C.sy(ry), rr * 0.5 * C.z, 3 * C.z, 0, 0, TAU); ctx.fill();
      }
      const hit = t >= T.rock;
      const rk = clamp((t - (T.rock - 1.2)) / 1.2);
      if (t < T.rock + 0.4) {
        const x = lerp(260, -6, rk);
        ctx.fillStyle = mix('#7a756e', '#202020', dark); ctx.beginPath(); ctx.ellipse(C.sx(x + 18), C.sy(14), 30 * C.z, 36 * C.z, 0, Math.PI, TAU); ctx.fill();
      }
      // him, struggling, then still
      const bob = hit ? 4 : Math.sin(now * 3.4) * 6 + Math.sin(now * 7) * 2;
      const P = hit ? { ...POSE, a: 0.3, blink: 1, open: 0.08 } : { ...POSE, a: 0.5, look: [Math.sin(now * 2), 0.8], open: 0.4 + 0.5 * Math.abs(Math.sin(now * 3)), mw: 0.8, mh: 1.2, widen: 1 };
      const lx = hit ? -20 - (t - T.rock) * 10 : -20 + Math.sin(now * 0.9) * 10;
      lambSwimming(ctx, C, lx, 10 + bob, hit ? 0 : now, 1.2, P);
      if (hit && t < T.rock + 1.4) {
        // stars round his head
        for (let i = 0; i < 5; i++) { const a = now * 4 + i * TAU / 5; ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(C.sx(lx + 10 + Math.cos(a) * 16), C.sy(-14 + bob + Math.sin(a) * 5), 2.2 * C.z, 0, TAU); ctx.fill(); }
      }
      // waves over him, and spray
      ctx.fillStyle = mix('#3f8fc4', '#18303f', dark);
      ctx.beginPath(); ctx.moveTo(0, C.sy(4));
      for (let x = 0; x <= W; x += 8) ctx.lineTo(x, C.sy(4 + Math.sin(x / 30 + now * 7) * 3 + Math.sin(x / 13 - now * 11)));
      ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      for (let i = 0; i < 30; i++) { const x = ((i * 47 - scroll * 1.3) % (W + 40) + W + 40) % (W + 40) - 20; ctx.beginPath(); ctx.arc(x, C.sy(4 + (i % 5) * 3), 1.5 + (i % 3), 0, TAU); ctx.fill(); }
      // darkness closing in
      const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * lerp(0.6, 0.02, dark), W / 2, H / 2, Math.max(W, H) * 0.75);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${0.35 + 0.65 * dark})`);
      ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
      if (t > T.dark) { ctx.fillStyle = `rgba(0,0,0,${ramp(t, T.dark, T.black)})`; ctx.fillRect(0, 0, W, H); }
    } else if (t < T.wake) {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    } else if (t < T.grow) {
      // his eyes open: cows, looking down at him
      const blur = 16 * (1 - ramp(t, 58.5, 60.5));
      ctx.save(); if (blur > 0.3) ctx.filter = `blur(${(blur * Math.min(W, H) / 600).toFixed(1)}px)`;
      sky(ctx, W, H, '#7ec2f2', '#d9f0ff');
      const g = ctx.createRadialGradient(W * 0.5, H * 0.5, 0, W * 0.5, H * 0.5, Math.min(W, H) * 0.3);
      g.addColorStop(0, 'rgba(255,250,220,0.7)'); g.addColorStop(1, 'rgba(255,250,220,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const s = Math.min(W, H) / 105;
      // round the middle, their chins towards it and their heads out past the edges; leaning in
      const cows = [[2.7, 'meh'], [3.75, 'frown'], [4.71, 'curious'], [5.65, 'meh'], [0.5, 'frown']];
      cows.forEach(([phi, mood], i) => {
        const lean = ramp(t, T.cows + i * 0.4, T.cows + 1 + i * 0.4) * 0.05;
        const near = i === 2 ? 0.66 : 1, rx = W * (0.3 - lean) * near, ry = H * (0.34 - lean) * near;
        cowFace(ctx, W / 2 + Math.cos(phi) * rx, H / 2 + Math.sin(phi) * ry, s * (i === 2 ? 1.15 : 1), phi + Math.PI / 2, mood, now, i);
      });
      // puzzled: question marks
      if (t > T.cows + 1.5) {
        ctx.font = `700 ${Math.round(s * 12)}px Georgia, serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#3a4a5a';
        for (const [fx, fy, k] of [[0.33, 0.12, 0], [0.88, 0.5, 1.2]]) { ctx.globalAlpha = ramp(t, T.cows + 1.5 + k, T.cows + 2 + k); ctx.fillText('?', W * fx, H * fy + Math.sin(now * 3 + k) * s * 2); }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      // the eyelids
      let o;
      const w = t - T.wake;
      if (w < 1) o = 0;
      else if (w < 1.6) o = 0.12 * ramp(w, 1, 1.4);
      else if (w < 2.1) o = 0.12 * (1 - ramp(w, 1.6, 2));
      else if (w < 2.6) o = 0;
      else if (w < 3.4) o = 0.35 * ramp(w, 2.6, 3.2);
      else if (w < 3.9) o = 0.35 * (1 - ramp(w, 3.4, 3.85));
      else if (w < 4.4) o = 0;
      else o = ramp(w, 4.4, 5.8);
      if (o < 1) {
        const e = H / 2 - o * H * 0.62, bulge = H * 0.12 * o;
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, e + bulge); ctx.quadraticCurveTo(W / 2, e - bulge, 0, e + bulge); ctx.fill();
        const e2 = H / 2 + o * H * 0.62;
        ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(W, H); ctx.lineTo(W, e2 - bulge); ctx.quadraticCurveTo(W / 2, e2 + bulge, 0, e2 - bulge); ctx.fill();
        // soft edges
        const soft = H * 0.06;
        for (const [y0, y1] of [[e - bulge * 0.5, e - bulge * 0.5 + soft], [e2 + bulge * 0.5, e2 + bulge * 0.5 - soft]]) {
          const gg = ctx.createLinearGradient(0, y0, 0, y1); gg.addColorStop(0, 'rgba(0,0,0,0.85)'); gg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = gg; ctx.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0));
        }
      }
    } else if (t < T.photo) {
      // growing up with the herd, walking up into the mountains
      growShot(ctx, W, H, now, 0);
      if (t > T.grow2 - 0.8) { ctx.globalAlpha = ramp(t, T.grow2 - 0.8, T.grow2 + 0.2); growShot(ctx, W, H, now, 1); ctx.globalAlpha = 1; }
      if (t > T.grow3 - 0.8) { ctx.globalAlpha = ramp(t, T.grow3 - 0.8, T.grow3 + 0.2); growShot(ctx, W, H, now, 2); ctx.globalAlpha = 1; }
      if (t > T.photo - 0.8) { ctx.globalAlpha = ramp(t, T.photo - 0.8, T.photo); photoShot(ctx, W, H, now); ctx.globalAlpha = 1; }
    } else if (t < T.dream) {
      photoShot(ctx, W, H, now);
      if (t > T.dream - 0.6) { ctx.globalAlpha = ramp(t, T.dream - 0.6, T.dream); dreamShot(ctx, W, H, now); ctx.globalAlpha = 1; }
    } else if (t < T.title) {
      dreamShot(ctx, W, H, now);
      if (t > T.title - 0.8) { ctx.globalAlpha = ramp(t, T.title - 0.8, T.title); titleShot(ctx, W, H, now); ctx.globalAlpha = 1; }
    } else titleShot(ctx, W, H, now);
    // a soft fade in at the start
    if (t < 1.5) { ctx.fillStyle = `rgba(0,0,0,${1 - t / 1.5})`; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
  }

  function drawParts(ctx, C) {
    for (const p of parts) {
      if (p.kind === 'drop') { ctx.fillStyle = `rgba(220,240,255,${clamp(p.life)})`; ctx.beginPath(); ctx.arc(C.sx(p.x), C.sy(p.y), Math.max(1, p.s * C.z), 0, TAU); ctx.fill(); }
    }
  }

  /** Growing up: k 0 a summer meadow (a lamb), 1 autumn hills, 2 a mountain path (grown up). */
  function growShot(ctx, W, H, now, k) {
    const t0 = [T.grow, T.grow2 - 0.8, T.grow3 - 0.8][k];
    const slope = [0, 0.22, 0.42][k];
    const ground = (x) => -x * slope;
    const walk = (t - t0) * 34;
    const jx = walk - 40;
    const C = camera(W, H, jx + 70, ground(jx + 70) - 50, 260);
    const skies = [['#5fb3ee', '#dff2ff'], ['#7aa6cf', '#f3dcc0'], ['#4f8fd0', '#e2eef8']];
    sky(ctx, W, H, ...skies[k]);
    if (k === 2) { range(ctx, W, H, C, 0.2, '#b9c8d8', -300, 900, 2, 1.2); range(ctx, W, H, C, 0.35, '#93a8bc', -100, 600, 5, 1); }
    else { range(ctx, W, H, C, 0.25, k ? '#c9a77a' : '#9fc7a8', 600 - C.cx * slope, 500, k + 1); range(ctx, W, H, C, 0.45, k ? '#b07d4a' : '#82b86e', 400 - C.cx * slope, 260, k + 3); }
    // the ground, sloping up
    ctx.fillStyle = ['#76c05a', '#b59a4a', '#8d8a80'][k];
    ctx.beginPath(); ctx.moveTo(C.sx(C.cx - 2000), C.sy(ground(C.cx - 2000)));
    ctx.lineTo(C.sx(C.cx + 2000), C.sy(ground(C.cx + 2000))); ctx.lineTo(W, H * 2); ctx.lineTo(0, H * 2); ctx.fill();
    if (k === 2) { ctx.fillStyle = '#f2f6fa'; for (let i = 0; i < 12; i++) { const x = Math.floor(C.cx / 160) * 160 - 900 + i * 160; ctx.beginPath(); ctx.ellipse(C.sx(x), C.sy(ground(x) + 10), 40 * C.z, 6 * C.z, -Math.atan(slope), 0, TAU); ctx.fill(); } }
    // trees (autumn ones dropping leaves)
    const leaf = [['#3f8f3a', '#58a84a'], ['#d2691e', '#e8a33a'], ['#2f5f3a', '#3f7a4a']][k];
    for (let i = 0; i < 8; i++) { const x = Math.floor(C.cx / 260) * 260 - 900 + i * 260 + (i % 2) * 70; if (k === 2 && i % 2) continue; tree(ctx, C, x, ground(x) + 2, k === 2 ? 0.8 : 1, ...leaf); }
    if (k === 1) for (let i = 0; i < 24; i++) { const x = ((i * 53 + now * 40) % W), y = ((i * 97 + now * 60) % H); ctx.fillStyle = ['#d2691e', '#e8a33a', '#b5482a'][i % 3]; ctx.beginPath(); ctx.ellipse(x + Math.sin(now * 2 + i) * 10, y, 4, 2, now + i, 0, TAU); ctx.fill(); }
    // the herd ahead, and him behind
    const tilt = -Math.atan(slope) * 0.6;
    for (let i = 0; i < 4; i++) {
      const x = jx + 70 + i * 75;
      ctx.save(); ctx.translate(C.sx(x), C.sy(ground(x))); ctx.rotate(tilt); ctx.scale(C.z * 1.15, C.z * 1.15); drawCritter(ctx, 'cow', now * 1.2 + i, false); ctx.restore();
    }
    const grown = [0.62, 0.82, 1][k], hs = [1.45, 1.2, 1][k];
    ctx.save(); ctx.translate(C.sx(jx), C.sy(ground(jx))); ctx.rotate(tilt); ctx.scale(C.z * grown, C.z * grown);
    drawGoat(ctx, { legs: 'walk', phase: now * 9, t: now, headScale: hs }, { ...POSE, look: [1, 0.1 + slope], smile: 0.5 });
    ctx.restore();
  }

  /** Mum's photo, held up, and him looking at it at sunset. */
  function photoShot(ctx, W, H, now) {
    const dt = t - T.photo;
    sky(ctx, W, H, '#e98a6a', '#ffd9a0');
    ctx.fillStyle = 'rgba(255,240,200,0.9)'; ctx.beginPath(); ctx.arc(W * 0.5, H * 0.72, Math.min(W, H) * 0.12, 0, TAU); ctx.fill();
    const C = camera(W, H, 0, 0, 400);
    range(ctx, W, H, C, 0.6, '#a5627a', 200, 260, 4, 1);
    range(ctx, W, H, C, 0.9, '#6e3f5a', 260, 180, 7, 1);
    const s = Math.min(W, H) / 26;
    ctx.save(); ctx.translate(W * 0.28, H * 0.56); ctx.scale(s, -s);
    drawHead(ctx, { ...POSE, a: 0.15, look: [1, -0.3], blink: dt > 2.6 && dt < 3 ? 1 : 0.15, tear: ramp(t, T.photo + 1.5, T.photo + 4), smile: 0.3, bow: 0.15 });
    ctx.restore();
    const pw = Math.min(W * 0.3, H * 0.42);
    const lift = ramp(t, T.photo - 0.5, T.photo + 0.8);
    drawMumPhoto(ctx, W * 0.66, H * (0.62 - 0.1 * lift), pw, 0, -0.08 + Math.sin(now * 2.2) * 0.02, now);
    // his hoof holding it
    ctx.fillStyle = '#d9d2c4'; ctx.strokeStyle = '#4a4339'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(W * 0.66 - pw * 0.3, H * (0.62 - 0.1 * lift) + pw * 0.62, pw * 0.09, pw * 0.07, 0.2, 0, TAU); ctx.fill(); ctx.stroke();
  }

  /** The dream: thought bubbles, and in the big one, finding her. */
  function dreamShot(ctx, W, H, now) {
    const dt = t - T.dream;
    sky(ctx, W, H, mix('#e98a6a', '#3d3a6a', ramp(t, T.dream, T.title)), mix('#ffd9a0', '#d98a7a', ramp(t, T.dream, T.title)));
    const C = camera(W, H, 0, 0, 400);
    range(ctx, W, H, C, 0.6, '#8a5070', 200, 260, 4, 1);
    // the ledge he sits on, and him
    ctx.fillStyle = '#4a3a48'; ctx.beginPath(); ctx.moveTo(0, H * 0.8); ctx.lineTo(W * 0.34, H * 0.82); ctx.lineTo(W * 0.38, H); ctx.lineTo(0, H); ctx.fill();
    const s = H / 220;
    ctx.save(); ctx.translate(W * 0.18, H * 0.81); ctx.scale(s * 1.6, s * 1.6);
    const eye = drawGoat(ctx, { legs: 'crouch', t: now }, { ...POSE, a: 0.2, look: [0.8, 0.9], smile: ramp(t, T.dream + 3, T.dream + 4), blink: 0.3 });
    ctx.restore();
    const hx = W * 0.18 + eye[0] * s * 1.6, hy = H * 0.81 + eye[1] * s * 1.6;
    // the bubbles rising to the big one
    const bx = W * 0.6, by = H * 0.38, R = Math.min(W * 0.32, H * 0.36);
    for (let i = 0; i < 3; i++) {
      const k = ramp(dt, 0.3 + i * 0.4, 0.6 + i * 0.4);
      if (k <= 0) continue;
      const x = lerp(hx + 20, bx - R * 0.8, (i + 1) / 4), y = lerp(hy - 30, by + R * 0.4, (i + 1) / 4);
      ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.beginPath(); ctx.arc(x, y, (4 + i * 4) * k * s * 1.3, 0, TAU); ctx.fill();
    }
    const big = ease((dt - 1.6) / 0.6);
    if (big > 0) {
      ctx.save();
      cloud(ctx, bx, by, R * big, 'rgba(255,255,255,0.95)');
      // inside: a peak, the two of them hugging, hearts
      ctx.beginPath(); ctx.ellipse(bx, by, R * 0.8 * big, R * 0.58 * big, 0, 0, TAU); ctx.clip();
      sky(ctx, W, H, '#9fd3f5', '#fff3d6');
      ctx.fillStyle = '#7a7f86'; ctx.beginPath(); ctx.moveTo(bx - R, by + R * 0.6); ctx.lineTo(bx - R * 0.1, by + R * 0.12); ctx.lineTo(bx + R * 0.1, by + R * 0.12); ctx.lineTo(bx + R, by + R * 0.6); ctx.fill();
      ctx.fillStyle = '#f2f6fa'; ctx.beginPath(); ctx.moveTo(bx - R * 0.22, by + R * 0.2); ctx.lineTo(bx - R * 0.1, by + R * 0.12); ctx.lineTo(bx + R * 0.1, by + R * 0.12); ctx.lineTo(bx + R * 0.24, by + R * 0.21); ctx.fill();
      const fs = R / 120;
      ctx.save(); ctx.translate(bx + R * 0.08, by + R * 0.13); ctx.scale(-fs, fs); ctx.translate(-50, -89);
      drawMumFigure(ctx, { hold: 'reach', reach: 1, lean: 0.1 }, now); ctx.restore();
      ctx.save(); ctx.translate(bx - R * 0.12, by + R * 0.13); ctx.scale(fs * 1.2, fs * 1.2);
      drawGoat(ctx, { legs: 'rear', rear: 0.8, t: now }, { ...POSE, blink: 0.8, smile: 1 }); ctx.restore();
      const A = ctx.globalAlpha;
      for (let i = 0; i < 6; i++) { const k = (now * 0.4 + i / 6) % 1; ctx.globalAlpha = A * (1 - k); heart(ctx, bx + Math.sin(i * 2.3 + now) * R * 0.25, by + R * 0.05 - k * R * 0.5, R * 0.05, ['#ff4f7b', '#ff8fb1'][i % 2]); }
      ctx.restore();
    }
  }

  /** It Begins… over the mountains at dusk. */
  function titleShot(ctx, W, H, now) {
    sky(ctx, W, H, '#1d2550', '#e0806a');
    // stars coming out
    const A = ctx.globalAlpha;
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 60; i++) { const x = (i * 137.5) % W, y = (i * 71.3) % (H * 0.5); ctx.globalAlpha = A * (0.4 + 0.6 * Math.abs(Math.sin(now + i))); ctx.fillRect(x, y, 2, 2); }
    ctx.globalAlpha = A;
    const C = camera(W, H, (t - T.title) * 20, 0, 400);
    range(ctx, W, H, C, 0.3, '#5a4a7a', 120, 300, 2, 1.2);
    range(ctx, W, H, C, 0.6, '#3a3058', 200, 240, 6, 1);
    range(ctx, W, H, C, 1, '#211c38', 260, 160, 9, 0.8);
    const k = ramp(t, T.title + 0.6, T.title + 2.2);
    const fs = Math.min(W * 0.11, H * 0.17);
    ctx.save(); ctx.globalAlpha = k * A;
    ctx.font = `italic 700 ${fs}px Georgia, "Times New Roman", serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = fs * 0.07; ctx.strokeStyle = 'rgba(30,20,50,0.8)'; ctx.strokeText('It Begins…', W / 2, H * 0.4);
    ctx.fillStyle = '#fff8ec'; ctx.fillText('It Begins…', W / 2, H * 0.4);
    ctx.restore();
    const out = ramp(t, OPENING_TIME - 1.4, OPENING_TIME);
    if (out > 0) { ctx.fillStyle = `rgba(0,0,0,${out})`; ctx.fillRect(0, 0, W, H); }
  }

  return {
    get t() { return t; },
    get done() { return done; },
    /** The song for now: the picnic, the river, quiet, then the herd. */
    get song() { return t < T.fall ? 'picnic' : t < T.rock ? 'river' : t < T.wake ? null : 'herd'; },
    events() { return events.splice(0); },
    step, draw,
    /** Skips on: to It Begins…, then out. */
    skip() { if (t < T.title) { t = T.title; parts.length = 0; for (const [at] of CUES) said.add('ev' + at); } else done = true; },
  };
}
