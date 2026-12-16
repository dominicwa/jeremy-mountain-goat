// Bomb Pulls drawn: the heat on him as he dives (on his head and shoulders, the side facing the
// ground), moving down his belly to his behind as he pulls, and the rocket's flame when it fires;
// the crater he leaves if he doesn't pull up, and his skeleton steaming in it. The simulation is
// in src/sim/goat.js (bomb); `emit` sheds the sparks, smoke and steam each frame.
import { BOMB } from '../config.js';

const TAU = Math.PI * 2;

/** Where on him it's hottest: his nose end in the dive, sliding along his belly to his tail in
 *  the pull, his tail when the rocket fires. [x, y, how hot 0 to 1]. */
export function heatSpot(g) {
  const B = g.bomb, c = Math.cos(g.th), s = Math.sin(g.th);
  // his belly side: down in his own frame
  const bx = s * g.facing, by = -c * g.facing;
  let u = 0; // 0: nose, 1: tail
  if (B.phase === 'pull') u = Math.min(1, B.t / (BOMB.pullTime * 0.6));
  else if (B.phase === 'fire' || B.phase === 'cool') u = 1;
  const along = 18 - 38 * u, down = 10 * Math.sin(Math.PI * u);
  return [g.cx + c * along + bx * down, g.cy + s * along + by * down, B.phase === 'fire' ? 1 : B.heat];
}

/** The glow on him, and the rocket's flame out of his behind. */
export function drawHeat(ctx, sx, sy, z, g, t) {
  const B = g.bomb;
  const [x, y, k] = heatSpot(g);
  if (k <= 0.05) return;
  const X = sx(x), Y = sy(y), r = (22 + 30 * k) * z;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const gr = ctx.createRadialGradient(X, Y, 0, X, Y, r);
  gr.addColorStop(0, `rgba(255,240,180,${0.9 * k})`); gr.addColorStop(0.4, `rgba(255,140,30,${0.7 * k})`); gr.addColorStop(1, 'rgba(255,60,0,0)');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(X, Y, r, 0, TAU); ctx.fill();
  if (B.phase === 'fire') {
    // the flame, back along from his tail, flickering
    const a = -g.th + Math.PI, L = (90 + 50 * Math.random()) * z * Math.min(1, 0.4 + B.t * 3);
    ctx.translate(X, Y); ctx.rotate(a);
    const fl = ctx.createLinearGradient(0, 0, L, 0);
    fl.addColorStop(0, 'rgba(255,255,220,0.95)'); fl.addColorStop(0.3, 'rgba(255,190,60,0.85)'); fl.addColorStop(1, 'rgba(255,60,0,0)');
    ctx.fillStyle = fl;
    ctx.beginPath(); ctx.moveTo(0, -12 * z); ctx.quadraticCurveTo(L * 0.5, -20 * z, L, 0); ctx.quadraticCurveTo(L * 0.5, 20 * z, 0, 12 * z); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

/** The crater: a scorched pit, glowing at first. */
export function drawCrater(ctx, sx, sy, z, c, t) {
  const age = t - c.t, X = sx(c.x), Y = sy(c.y);
  ctx.save();
  ctx.translate(X, Y); ctx.rotate(-c.a);
  ctx.fillStyle = 'rgba(30,24,20,0.55)'; ctx.beginPath(); ctx.ellipse(0, -2 * z, 58 * z, 16 * z, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#1b1612'; ctx.beginPath(); ctx.ellipse(0, 0, 40 * z, 12 * z, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#0c0a08'; ctx.beginPath(); ctx.ellipse(0, 2 * z, 26 * z, 7 * z, 0, 0, TAU); ctx.fill();
  const glow = Math.max(0, 1 - age / 6);
  if (glow > 0) {
    ctx.strokeStyle = `rgba(255,120,30,${0.8 * glow})`; ctx.lineWidth = 3 * z;
    ctx.beginPath(); ctx.ellipse(0, 0, 40 * z, 12 * z, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  }
  ctx.restore();
}

/** What's left of him: a little skeleton lying in the pit (age: seconds since). */
export function drawSkeleton(ctx, sx, sy, z, S, age) {
  ctx.save();
  ctx.translate(sx(S.x), sy(S.y)); ctx.rotate(-S.a); ctx.scale(z, z);
  ctx.translate(0, -4);
  const hot = Math.max(0, 1 - age / 5);
  const bone = hot > 0 ? `rgb(${240},${Math.round(230 - 90 * hot)},${Math.round(210 - 170 * hot)})` : '#ece4d0';
  ctx.strokeStyle = bone; ctx.fillStyle = bone; ctx.lineCap = 'round'; ctx.lineWidth = 2.2;
  // the spine and ribs
  ctx.beginPath(); ctx.moveTo(-20, -2); ctx.lineTo(14, -3); ctx.stroke();
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) { const x = -10 + i * 4; ctx.beginPath(); ctx.moveTo(x, -3); ctx.quadraticCurveTo(x + 3, 4, x + 1, 7); ctx.stroke(); }
  // the legs, all in a heap
  for (const [x0, a] of [[-16, 0.5], [-12, 1.1], [8, 0.3], [12, 0.9]]) {
    ctx.beginPath(); ctx.moveTo(x0, -1); ctx.lineTo(x0 + Math.cos(a) * 9, -1 + Math.sin(a) * 6); ctx.lineTo(x0 + Math.cos(a) * 9 + 6, 3); ctx.stroke();
  }
  // the tail bones
  ctx.beginPath(); ctx.moveTo(-20, -2); ctx.lineTo(-26, -5); ctx.stroke();
  // the skull, with its horns and empty eyes
  ctx.beginPath(); ctx.ellipse(20, -6, 6, 4.4, -0.2, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(26, -8, 4, 2.6, -0.3, 0, TAU); ctx.fill();
  ctx.fillStyle = '#2a211a';
  ctx.beginPath(); ctx.arc(20, -7, 1.5, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(28, -8.5, 0.7, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#3a342e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(17, -10); ctx.quadraticCurveTo(13, -16, 8, -15); ctx.stroke();
  ctx.restore();
}

/** Each frame: sparks off him while he's hot, smoke out of the craters, steam off his bones. */
export function emit(fx, g, craters, t, dt) {
  const n = (rate) => Math.floor(rate * dt + Math.random());
  if (g.bomb && !g.dead) {
    const [x, y, k] = heatSpot(g);
    if (k > 0.2) fx.heat(x, y, g.vx, g.vy, n(g.bomb.phase === 'fire' ? 260 : 140 * k * k), k);
    if (g.bomb.phase === 'fire') fx.smoke(x, y, n(30), 8);
  }
  for (const c of craters) {
    const age = t - c.t;
    if (age < 25) fx.smoke(c.x, c.y + 4, n(age < 4 ? 14 : 3), 12);
  }
  if (g.skeleton) for (let i = n(18); i > 0; i--) fx.steam(g.skeleton.x, g.skeleton.y + 6);
}
