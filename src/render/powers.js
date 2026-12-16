// The power-ups as you see them: the parachute over him, the rainbow rocket under him and its
// trail, the ladder, and the music notes going round him. The hat, the guitar and his shaved
// skin are drawn with his body (render/body.js).
import { POWER } from '../config.js';
import { ladderZone, golfPath } from '../sim/powers.js';
import { heart } from './scene.js';
import { drawNote } from './icons.js';

const TAU = Math.PI * 2;
const RAINBOW = ['#ff4d4d', '#ff9f1c', '#ffe14d', '#5fdd6b', '#4db8ff', '#9b6bff'];
const trail = []; // { x, y, a, t }: where the rocket has been

/** Behind his body: the trail, the rocket, the parachute and the ladder. */
export function drawPowersBack(ctx, sx, sy, z, g, t, dt) {
  // the rainbow trail, fading
  for (const p of trail) p.t += dt;
  while (trail.length && trail[0].t > 2.5) trail.shift();
  if (g.state === 'rocket') {
    const c = Math.cos(g.rocketA), s = Math.sin(g.rocketA);
    trail.push({ x: g.cx - c * 34 - s * -20, y: g.cy - s * 34 + c * -20, a: g.rocketA, t: 0 });
  } else if (g.rk) {
    // the rocket flying on its own
    const c = Math.cos(g.rk.a), s = Math.sin(g.rk.a);
    trail.push({ x: g.rk.x - c * 34, y: g.rk.y - s * 34, a: g.rk.a, t: 0 });
  }
  if (trail.length > 1) {
    ctx.lineCap = 'round';
    RAINBOW.forEach((col, k) => {
      const off = (k - 2.5) * 2.2;
      ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.5, 2.4 * z);
      ctx.beginPath();
      trail.forEach((p, i) => {
        const nx = -Math.sin(p.a), ny = Math.cos(p.a);
        const X = sx(p.x + nx * off * (1 + p.t)), Y = sy(p.y + ny * off * (1 + p.t) - p.t * 20);
        if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
      });
      ctx.globalAlpha = 0.85;
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
    // sparks
    for (let i = Math.max(0, trail.length - 12); i < trail.length; i++) {
      const p = trail[i];
      ctx.fillStyle = RAINBOW[(i + Math.floor(t * 20)) % 6];
      ctx.fillRect(sx(p.x + (Math.random() - 0.5) * 20) - 1.5, sy(p.y + (Math.random() - 0.5) * 20) - 1.5, 3, 3);
    }
  }
  if (g.state === 'rocket') rocket(ctx, sx(g.cx), sy(g.cy), z, g.rocketA, t);
  if (g.rk) rocket(ctx, sx(g.rk.x), sy(g.rk.y), z, g.rk.a, t, 0);
  if (g.state === 'chute') chute(ctx, sx, sy, z, g, t);
  if (g.ladder) ladder(ctx, sx, sy, z, g.ladder);
}

/** In front: the rescue helicopter and its rope, and the music notes that cushion his falls. */
export function drawPowersFront(ctx, sx, sy, z, g, t) {
  if (g.heli) heli(ctx, sx, sy, z, g, t);
  if (g.state === 'drink') jar(ctx, sx, sy, z, g, t);
  if (g.love && !g.dead) {
    // love hearts going round him
    for (let i = 0; i < 7; i++) {
      const a = t * 1.3 + (i / 7) * TAU;
      heart(ctx, sx(g.cx + Math.cos(a) * 40), sy(g.cy + Math.sin(a) * 28 + Math.sin(t * 4 + i) * 4), (7 + 2 * Math.sin(t * 6 + i)) * z, i % 2 ? '#ff5c8a' : '#ff9ab8');
    }
  }
  if (g.dead) return;
  // laid out in an arc for the giant bajo: from where he stands, or still ahead of him in flight
  const G = g.golf;
  if (G && (G.phase === 'swing' || G.phase === 'fly')) { arcNotes(ctx, sx, sy, z, G.path, G.phase === 'fly' ? G.t * 60 : 0, t); return; }
  if (T0 && g.state === 'stand' && g.arc > 0 && g.notes > 0) { arcNotes(ctx, sx, sy, z, golfPath(g, T0).pts, 0, t, g.arc); return; }
  if (!(g.notes > 0)) return;
  const n = g.notes * 3;
  ctx.textAlign = 'center';
  ctx.font = `700 ${Math.max(10, 13 * z)}px system-ui, sans-serif`;
  for (let i = 0; i < n; i++) {
    const a = t * 1.6 + (i / n) * TAU;
    const X = sx(g.cx + Math.cos(a) * 36), Y = sy(g.cy + Math.sin(a) * 26 + Math.sin(t * 5 + i) * 3);
    ctx.fillStyle = ['#ffe27a', '#ff9ad5', '#9fd8ff', '#bff08f'][i % 4];
    ctx.strokeStyle = 'rgba(30,30,40,0.6)'; ctx.lineWidth = 2;
    drawNote(ctx, X, Y, Math.max(10, 14 * z), i % 2 === 0, ctx.fillStyle);
  }
}

function rocket(ctx, X, Y, z, a, t, under = 20) {
  ctx.save();
  ctx.translate(X, Y); ctx.rotate(-a); ctx.scale(z, z);
  ctx.translate(0, under); // under him
  // flames
  for (let i = 0; i < 3; i++) {
    const L = 16 + Math.random() * 14 - i * 4;
    ctx.fillStyle = RAINBOW[(i * 2 + Math.floor(t * 30)) % 6];
    ctx.beginPath(); ctx.moveTo(-30, -4 + i); ctx.lineTo(-30 - L, 0); ctx.lineTo(-30, 4 - i); ctx.fill();
  }
  // the body: striped, with a red nose and fins
  ctx.fillStyle = '#f4f4f8'; ctx.strokeStyle = '#3a3550'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-30, -5); ctx.lineTo(22, -5); ctx.quadraticCurveTo(36, 0, 22, 5); ctx.lineTo(-30, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
  RAINBOW.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(-24 + i * 6, -5, 3, 10); });
  ctx.fillStyle = '#e8414b';
  ctx.beginPath(); ctx.moveTo(22, -5); ctx.quadraticCurveTo(36, 0, 22, 5); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-30, -5); ctx.lineTo(-36, -12); ctx.lineTo(-22, -5); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-30, 5); ctx.lineTo(-36, 12); ctx.lineTo(-22, 5); ctx.fill();
  ctx.restore();
}

function chute(ctx, sx, sy, z, g, t) {
  const tilt = g.vx / POWER.chuteDrift * 0.3;
  const top = { x: g.cx - Math.sin(tilt) * 70, y: g.cy + Math.cos(tilt) * 70 };
  const R = 46;
  ctx.save();
  // the lines
  ctx.strokeStyle = 'rgba(60,60,60,0.8)'; ctx.lineWidth = Math.max(1, 0.8 * z);
  for (const k of [-1, -0.35, 0.35, 1]) {
    ctx.beginPath(); ctx.moveTo(sx(g.cx), sy(g.cy + 8));
    ctx.lineTo(sx(top.x + Math.cos(tilt) * R * k), sy(top.y + Math.sin(tilt) * R * k - 4));
    ctx.stroke();
  }
  // the canopy, in coloured panels
  ctx.translate(sx(top.x), sy(top.y)); ctx.rotate(-tilt); ctx.scale(z, z);
  const cols = ['#e84a4a', '#f4f1ea', '#e84a4a', '#f4f1ea', '#e84a4a', '#f4f1ea'];
  const breathe = 1 + Math.sin(t * 3) * 0.03;
  for (let i = 0; i < 6; i++) {
    const a0 = Math.PI + (i / 6) * Math.PI, a1 = Math.PI + ((i + 1) / 6) * Math.PI;
    ctx.fillStyle = cols[i];
    ctx.beginPath(); ctx.moveTo(0, 6);
    ctx.ellipse(0, 0, R * breathe, 26, 0, a0, a1);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = '#7a2222'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(0, 0, R * breathe, 26, 0, Math.PI, TAU); ctx.stroke();
  ctx.restore();
}

const ZONE = { red: '#ff3b30', orange: '#ff9500', yellow: '#ffd60a', green: '#34c759', over: '#ff3b30' };

function ladder(ctx, sx, sy, z, L) {
  // falling: it swings down from the edge and drops away (in two halves if it snapped)
  let a = L.ang, x0 = L.x0, y0 = L.y0;
  const fall = L.phase === 'fall';
  if (fall) {
    const k = Math.min(1, L.t * 1.6);
    a = L.ang - L.dir * k * k * 1.4;
    y0 -= Math.max(0, L.t - 0.6) ** 2 * 900;
  }
  if (fall && L.broke) {
    const half = L.len / 2, c0 = Math.cos(L.ang), s0 = Math.sin(L.ang);
    const k = Math.min(1, L.t * 1.6), drop = Math.max(0, L.t - 0.3) ** 2 * 900;
    rails(ctx, sx, sy, z, x0, y0, a, half);
    // the far half, tumbling down on its own
    const mx = L.x0 + c0 * half, my = L.y0 + s0 * half - drop;
    rails(ctx, sx, sy, z, mx, my, L.ang + L.dir * k * 2.4, half);
    return;
  }
  rails(ctx, sx, sy, z, x0, y0, a, L.len);
  if (L.phase !== 'out') return;
  // going out: its end glows the colour of when to stop it, and the far lip is marked
  const zone = ladderZone(L), col = ZONE[zone];
  const c = Math.cos(a), s = Math.sin(a);
  const ex = x0 + c * L.len, ey = y0 + s * L.len;
  ctx.save();
  ctx.fillStyle = col; ctx.globalAlpha = 0.35;
  ctx.beginPath(); ctx.arc(sx(ex), sy(ey), 16 * z, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1; ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, 3 * z);
  ctx.beginPath(); ctx.arc(sx(ex), sy(ey), 9 * z, 0, Math.PI * 2); ctx.stroke();
  if (L.ok) {
    const tx = x0 + c * L.need, ty = y0 + s * L.need;
    ctx.setLineDash([4 * z, 4 * z]); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = Math.max(1.5, 2 * z);
    ctx.beginPath(); ctx.moveTo(sx(tx), sy(ty - 14)); ctx.lineTo(sx(tx), sy(ty + 30)); ctx.stroke();
  }
  ctx.restore();
}

function rails(ctx, sx, sy, z, x0, y0, a, len) {
  const c = Math.cos(a), s = Math.sin(a);
  const ex = x0 + c * len, ey = y0 + s * len;
  const nx = -s * 5, ny = c * 5;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = Math.max(1.5, 2.4 * z);
  for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx(x0 + nx * k), sy(y0 + ny * k)); ctx.lineTo(sx(ex + nx * k), sy(ey + ny * k)); ctx.stroke(); }
  ctx.strokeStyle = '#a8763f'; ctx.lineWidth = Math.max(1, 1.6 * z);
  for (let d = 6; d < len; d += 12) {
    const px = x0 + c * d, py = y0 + s * d;
    ctx.beginPath(); ctx.moveTo(sx(px - nx), sy(py - ny)); ctx.lineTo(sx(px + nx), sy(py + ny)); ctx.stroke();
  }
  ctx.restore();
}

// The rescue helicopter: red and white, a bubble window, skids, its blades a blur. Its rope
// hangs from (H.x, H.y), under its belly; carrying him, the end loops round his middle.
function heli(ctx, sx, sy, z, g, t) {
  const H = g.heli;
  const holding = H.phase === 'lift' || H.phase === 'carry' || H.phase === 'lower';
  // the rope
  if (H.rope > 0) {
    const endX = holding ? g.cx : H.x + Math.sin(t * 3) * 3, endY = holding ? g.cy + 4 : H.y - H.rope;
    ctx.save();
    ctx.strokeStyle = '#e8d9a8'; ctx.lineWidth = Math.max(1.2, 2 * z); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx(H.x), sy(H.y));
    ctx.quadraticCurveTo(sx((H.x + endX) / 2 + Math.sin(t * 2) * 6), sy((H.y + endY) / 2), sx(endX), sy(endY)); ctx.stroke();
    // the loop: round him once he's held, open and swinging while it comes down
    ctx.beginPath(); ctx.ellipse(sx(endX), sy(endY - (holding ? 4 : 10)), (holding ? 17 : 10) * z, (holding ? 6 : 9) * z, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  // which way it faces: towards him coming in, towards home carrying him
  const f = H.phase === 'in' ? -H.side : H.side;
  const moving = H.phase === 'in' || H.phase === 'carry' || H.phase === 'away';
  const tilt = moving ? 0.12 : Math.sin(t * 1.7) * 0.03;
  ctx.save();
  ctx.translate(sx(H.x), sy(H.y + 26));
  ctx.scale(z * f, z);
  ctx.rotate(tilt);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 1.6 / z * 1.5;
  // tail boom and fin
  ctx.fillStyle = '#d8312b';
  ctx.beginPath(); ctx.moveTo(-18, -6); ctx.lineTo(-70, -10); ctx.lineTo(-74, -22); ctx.lineTo(-66, -22); ctx.lineTo(-60, -14); ctx.lineTo(-18, -12); ctx.closePath(); ctx.fill(); ctx.stroke();
  // tail rotor, spinning
  ctx.save(); ctx.translate(-72, -16); ctx.rotate(t * 40);
  ctx.fillStyle = 'rgba(40,40,48,0.5)'; ctx.fillRect(-1.2, -11, 2.4, 22); ctx.restore();
  // skids
  ctx.strokeStyle = '#3a3a42'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-24, 20); ctx.lineTo(26, 20); ctx.quadraticCurveTo(32, 20, 33, 15);
  ctx.moveTo(-12, 20); ctx.lineTo(-10, 12); ctx.moveTo(14, 20); ctx.lineTo(12, 12); ctx.stroke();
  // body
  ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 1.6 / z * 1.5;
  ctx.fillStyle = '#e23a33';
  ctx.beginPath(); ctx.ellipse(2, 0, 30, 15, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f4f1ea';
  ctx.beginPath(); ctx.ellipse(-2, 5, 24, 5, 0, 0, TAU); ctx.fill();
  // a white cross on its side
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-12, -6, 9, 3); ctx.fillRect(-9, -9, 3, 9);
  // the bubble window, and the pilot
  ctx.fillStyle = '#9fd8ff';
  ctx.beginPath(); ctx.ellipse(18, -2, 13, 11, 0.2, -Math.PI * 0.95, Math.PI * 0.45); ctx.lineTo(10, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2a2a30'; ctx.beginPath(); ctx.arc(16, -3, 3.5, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(22, -6, 3, 1.6, 0.6, 0, TAU); ctx.fill();
  // the mast and the main blades, a flickering blur
  ctx.fillStyle = '#3a3a42'; ctx.fillRect(-1.5, -20, 3, 6);
  const sw = 62 + Math.sin(t * 50) * 6;
  ctx.fillStyle = 'rgba(40,40,48,0.35)';
  ctx.beginPath(); ctx.ellipse(0, -21, sw, 2.2, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(30,30,36,0.85)';
  const b = Math.cos(t * 60) * sw;
  ctx.fillRect(Math.min(0, b), -22, Math.abs(b), 2);
  ctx.restore();
}

// the jar of tadpoles, tipped up to his mouth as he gulps
function jar(ctx, sx, sy, z, g, t) {
  const k = Math.min(1, g.drinkT / 0.4);
  const x = g.cx + g.facing * 30, y = g.cy + 10 + 6 * k;
  ctx.save();
  ctx.translate(sx(x), sy(y)); ctx.scale(z, z); ctx.rotate(-g.facing * (0.3 + 1.1 * k));
  ctx.fillStyle = 'rgba(170,220,190,0.8)'; ctx.fillRect(-6, -9, 12, 16);
  ctx.strokeStyle = '#2a2622'; ctx.lineWidth = 1; ctx.strokeRect(-6, -9, 12, 16);
  ctx.fillStyle = '#c9a66b'; ctx.fillRect(-6.6, -11, 13.2, 2.4);
  // what's left of the tadpoles, wriggling
  const left = Math.max(0, 5 - Math.floor(g.drinkT * 3));
  ctx.fillStyle = '#2b2b2b';
  for (let i = 0; i < left; i++) {
    const px = -3 + (i % 3) * 3, py = 4 - Math.floor(i / 3) * 4 + Math.sin(t * 8 + i) * 0.8;
    ctx.beginPath(); ctx.ellipse(px, py, 1.3, 1, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

let T0 = null;
/** The level, for drawing the arc (golfPath needs the rock). */
export function setPowersLevel(T) { T0 = T; }

const NOTE_COLS = ['#ffe27a', '#ff9ad5', '#9fd8ff', '#bff08f'];
/** Notes spaced along an arc's points, from index `from` on; they grow out from him as it opens. */
function arcNotes(ctx, sx, sy, z, pts, from, t, open = 1) {
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(30,30,40,0.6)'; ctx.lineWidth = 2;
  let d = 0, k = 0;
  for (let i = 1; i < pts.length; i++) {
    d += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (d < 30) continue;
    d = 0; k++;
    if (i < from) continue;
    const bob = Math.sin(t * 5 + k) * 3, X = sx(pts[i][0]), Y = sy(pts[i][1] + bob);
    const last = i >= pts.length - 3;
    drawNote(ctx, X, Y, Math.max(10, (last ? 20 : 14) * z * (0.85 + 0.15 * Math.sin(t * 8 + k))), k % 2 === 0, NOTE_COLS[k % 4]);
  }
}

// the giant bajo's swing: (seconds since Jump, angle back from him), eased between
const SWING = [[0, 0.25], [0.8, 0.18], [1.25, 0.42], [1.6, 0.14], [2.1, 0.72], [2.45, 0.14], [3.15, 1.9], [3.4, 1.9]];
function swingAngle(t) {
  const hit = POWER.golfHit;
  if (t >= hit) { const u = Math.min(1, (t - hit) / 0.45); return -1.6 * (1 - (1 - u) * (1 - u)); }
  if (t >= 3.4) { const u = (t - 3.4) / (hit - 3.4); return 1.9 * (1 - u * u); } // whoosh
  for (let i = 1; i < SWING.length; i++) {
    const [t1, a1] = SWING[i];
    if (t <= t1) { const [t0, a0] = SWING[i - 1], u = (t - t0) / (t1 - t0); return a0 + (a1 - a0) * u * u * (3 - 2 * u); }
  }
  return 1.9;
}

/** The giant bajo sexto: lining up behind him and swinging like a golfer's club, and coming
 *  back to scoop him up when he's crashed. H: the screen's height in pixels. */
export function drawGolf(ctx, sx, sy, z, g, H, back) {
  const G = g.golf;
  if (!G || (G.phase === 'scoop') !== back) return;
  const L = (H * 0.85) / z; // nearly the height of the screen
  const F = G.from, dir = G.dir;
  let px, py, a, alpha = 1;
  if (G.phase === 'swing' || G.phase === 'fly') {
    const t = G.phase === 'swing' ? G.t : POWER.golfHit + G.t;
    if (G.phase === 'fly' && G.t > 0.45) alpha = Math.max(0, 1 - (G.t - 0.45) / 0.5);
    if (alpha <= 0) return;
    const drop = t < 0.8 ? (1 - t / 0.8) ** 2 * L * 1.2 : 0; // coming down from the sky
    px = F.cx - dir * 22; py = F.cy + L * 0.86 + drop;
    a = swingAngle(t);
    // a blur behind it as it whooshes through
    if (t > 3.4 && t < POWER.golfHit + 0.15) for (let k = 1; k <= 4; k++) bajo(ctx, sx(px), sy(py), L * z, dir * swingAngle(t - k * 0.025), 0.12);
  } else if (G.phase === 'scoop') {
    // carrying him home on its body
    const u = Math.min(1, G.t / 0.4);
    px = g.cx - dir * 4; py = g.cy - 22 + L * 0.73 + (1 - u) * L; // his hooves on the top of its body
    a = 0;
  } else return;
  bajo(ctx, sx(px), sy(py), L * z, dir * a, alpha);
}

/** A bajo sexto hanging from (X, Y), Ls pixels long, turned by a. */
function bajo(ctx, X, Y, Ls, a, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(X, Y); ctx.rotate(a); ctx.scale(Ls / 100, Ls / 100);
  ctx.lineJoin = 'round';
  // the head with its tuning pegs, six pairs
  ctx.fillStyle = '#2d1d10'; ctx.fillRect(-4.5, 0, 9, 9);
  ctx.fillStyle = '#e8d9a8';
  for (let i = 0; i < 6; i++) { ctx.fillRect(-6.5, 1 + i * 1.3, 2, 0.8); ctx.fillRect(4.5, 1 + i * 1.3, 2, 0.8); }
  // the neck and frets
  ctx.fillStyle = '#5b3a1e'; ctx.fillRect(-3.2, 9, 6.4, 52);
  ctx.strokeStyle = '#c9b27a'; ctx.lineWidth = 0.35;
  for (let i = 0; i < 12; i++) { const y = 11 + i * 4.2; ctx.beginPath(); ctx.moveTo(-3.2, y); ctx.lineTo(3.2, y); ctx.stroke(); }
  // the body: two lobes, honey wood with a dark edge
  ctx.fillStyle = '#c4863f'; ctx.strokeStyle = '#3a2210'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.ellipse(0, 70, 12, 11, 0, 0, TAU); ctx.ellipse(0, 87, 16.5, 14, 0, 0, TAU); ctx.fill('nonzero'); ctx.stroke();
  ctx.fillStyle = '#c4863f'; ctx.beginPath(); ctx.ellipse(0, 70, 11.4, 10.4, 0, 0, TAU); ctx.ellipse(0, 87, 15.9, 13.4, 0, 0, TAU); ctx.fill('nonzero');
  ctx.fillStyle = 'rgba(255,230,170,0.25)'; ctx.beginPath(); ctx.ellipse(-4, 84, 7, 9, -0.3, 0, TAU); ctx.fill();
  // the sound hole, its ring, and the bridge
  ctx.fillStyle = '#1e140a'; ctx.beginPath(); ctx.arc(0, 73, 4.6, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#e8d9a8'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(0, 73, 5.6, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#2d1d10'; ctx.fillRect(-6, 91, 12, 2.2);
  // twelve strings, in pairs
  ctx.strokeStyle = 'rgba(255,245,215,0.85)'; ctx.lineWidth = 0.18;
  for (let i = 0; i < 6; i++) for (const o of [-0.25, 0.25]) { const x = -2.5 + i + o; ctx.beginPath(); ctx.moveTo(x * 0.8, 2); ctx.lineTo(x * 1.6, 92); ctx.stroke(); }
  ctx.restore();
}
