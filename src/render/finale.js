// The ending, after the last level of Everest: a scene played once, in time with its song
// (`finale` in songs.js, 72 beats a minute: a bar is 3⅓ seconds).
//
// Jeremy struggles up the last spikes into the mist. At the top he can barely see; a gap opens
// and someone's there. The mist clears, he stares, his eyes widen and shake, a tear wells up.
// It's his Mum. He tries to get up and falls; she reaches out a hoof. Love rays all round her;
// he shows her the photo from his pocket; they hug and cry. The camera pulls out over their
// new home, a paddock on the top of the world, and the mountains, rivers, waterfalls, animals
// and birds all round. The End. Then a cow wanders on and sprays milk over everything.
//
// Everything is drawn here, in code; the world is y down, the top of the mountain at y = 0.
import { drawHead } from '../ui/logohead.js';
import { drawMumFigure, drawMumPhoto } from './mum.js';
import { drawCritter } from './critters.js';
import { heart } from './scene.js';
import { fluff, FUR, OUTLINE, HORN, LEG_COLOUR } from './art.js';

export const FINALE_TIME = 95;
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
/** 0 before a, rising to 1 at b. */
const ramp = (t, a, b) => ease((t - a) / (b - a));
/** A hop from p to q over [a, b], peaking `h` above the higher. */
const hop = (t, a, b, p, q, h) => {
  const k = clamp((t - a) / (b - a));
  return [lerp(p[0], q[0], k), lerp(p[1], q[1], k) - Math.sin(k * Math.PI) * h];
};

// the last spikes, climbing to the top (x, the top's y)
const SPIKES = [[-1270, 340], [-1030, 235], [-800, 140], [-580, 62]];
const EDGE = -430; // where the top begins
const surface = (x) => (x < EDGE - 40 ? 4000 : -6 * Math.sin(x / 170) - 4 * Math.sin(x / 53 + 1) + 6);
const MUM_AT = 95; // where they meet: Jeremy at -MUM_AT, Mum at +MUM_AT, closing in

// Jeremy's way up: [time, x, y, state] where state is how he's standing
function jeremyAt(t) {
  const top = (i) => [SPIKES[i][0], SPIKES[i][1]];
  if (t < 0.8) return { p: top(0), legs: 'stand', pant: 1 };
  if (t < 2) return { p: hop(t, 0.8, 2, top(0), top(1), 70), legs: 'air' };
  if (t < 2.6) return { p: top(1), legs: 'crouch', pant: 1 };
  // a jump that falls short: hanging off the lip, then scrambling up
  if (t < 3.8) { const p = hop(t, 2.6, 3.8, top(1), [SPIKES[2][0] - 26, SPIKES[2][1] + 22], 60); return { p, legs: 'air' }; }
  if (t < 5.3) { const k = ramp(t, 4.2, 5.3); return { p: [SPIKES[2][0] - 26 + k * 26, SPIKES[2][1] + 22 - k * 22], legs: 'hang', k }; }
  if (t < 5.9) return { p: top(2), legs: 'crouch', pant: 1 };
  if (t < 7) return { p: hop(t, 5.9, 7, top(2), top(3), 60), legs: 'air' };
  if (t < 7.6) return { p: top(3), legs: 'crouch', pant: 1 };
  if (t < 8.8) return { p: hop(t, 7.6, 8.8, top(3), [EDGE + 50, surface(EDGE + 50)], 70), legs: 'air' };
  // he lands, stumbles to his knees, gets up, and walks on into the mist
  if (t < 10.2) return { p: [EDGE + 50, surface(EDGE + 50)], legs: t < 9.1 ? 'crouch' : 'fallen', pant: 1 };
  if (t < 16.7) { const x = lerp(EDGE + 50, -170, ramp(t, 10.4, 15.5)); return { p: [x, surface(x)], legs: t < 15.5 ? 'walk' : 'stand', pant: 1, phase: t * 5 }; }
  if (t < 26.7) {
    // the gap in the mist: he struggles on, trips, goes on; then stops and stares
    let x = lerp(-170, -MUM_AT - 20, ramp(t, 18.5, 23));
    const tripped = t > 20.3 && t < 21.3;
    return { p: [x, surface(x)], legs: tripped ? 'fallen' : t > 18.5 && t < 23 ? 'walk' : 'stand', phase: t * 4.5, pant: 1 };
  }
  // clambering to get up, falling again; looking up at her; standing; hugging
  const x = -MUM_AT - 20;
  if (t < 46.7) {
    const tryUp = t > 37 && t < 40 ? Math.sin(ramp(t, 37, 40) * Math.PI) : 0;
    return { p: [x, surface(x)], legs: t > 36.5 && t < 46.7 && tryUp < 0.3 ? 'fallen' : 'crouch', rise: tryUp };
  }
  if (t < 53.3) return { p: [x, surface(x)], legs: 'stand' };
  const k = ramp(t, 53.3, 55.5), hx = lerp(x, MUM_AT - 48, k);
  return { p: [hx, surface(hx)], legs: k > 0.3 ? 'rear' : 'walk', phase: t * 4, rear: ramp(t, 54, 55.5) };
}

/** Jeremy, side on and facing right, his hooves at (0, 0) of the current transform. */
export function drawGoat(ctx, S, P) {
  const legs = S.legs || 'stand', ph = S.phase || 0;
  const fallen = legs === 'fallen' ? 1 : 0, crouch = legs === 'crouch' ? 1 - (S.rise || 0) * 0.6 : 0;
  const rear = legs === 'rear' ? S.rear ?? 1 : 0;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // up on his hind legs to hug
  ctx.translate(-8, 0); ctx.rotate(-rear * 0.95); ctx.translate(8, 0);
  const T = S.t || 0;
  // struggling: on the ground he heaves and kicks, trying to get his legs under him
  const heave = fallen ? Math.max(0, Math.sin(T * 3.1)) * 2.2 + Math.sin(T * 7.3) * 0.5 : 0;
  // walking, worn out: the body dips with each step
  const bob = legs === 'walk' ? Math.abs(Math.sin(ph)) * 1.4 : 0;
  const bodyY = -18 + crouch * 5 + fallen * 7.5 - heave + bob - (S.pant ? Math.sin(ph * 2 + T * 3.9) * 0.6 : 0);
  ctx.translate(-4, bodyY); ctx.rotate(fallen ? Math.sin(T * 2.3) * 0.06 - 0.04 : 0); ctx.translate(4, -bodyY);
  // the legs: back two behind the body, front two in front. Hooves on the ground are placed
  // and the knee found from them (front knees bend forward, hind hocks back)
  const L1 = 7.2, L2 = 7.2;
  const leg = (x, front, far) => {
    const hx = x, hy = bodyY + 4;
    const off = (front ? 0 : Math.PI) + (far ? Math.PI : 0) + (front ? 0 : 0.5);
    let fx = hx, fy = 0, free = null;
    if (legs === 'stand') fx = hx + (front ? 1 : -1) + (far ? 1.5 : 0);
    else if (legs === 'walk') {
      // a tired, uneven gait: the swing lifts the hoof, the stance drags it back
      const s = Math.sin(ph + off), lift = Math.max(0, Math.cos(ph + off));
      fx = hx + s * 4.2 + (far ? 1 : 0); fy = -lift * lift * 3.2;
    } else if (crouch) fx = hx + (front ? 2.5 : -2.5) * crouch + (far ? 1 : 0);
    else if (fallen) {
      // pawing at the ground: each leg reaches, pushes and slips at its own time
      const w = T * (front ? 4.2 : 3.4) + off * 1.3;
      fx = hx + (front ? 8 : -7) + Math.sin(w) * 5; fy = -Math.max(0, Math.cos(w)) * 4.5;
    } else if (legs === 'air') free = [front ? -0.9 : 0.9, 1.2];
    else if (legs === 'hang') free = [front ? -1.6 + (S.k || 0) * 1.2 : 0.3 - (S.k || 0) * 0.5, 0.4];
    if (rear) free = front ? [-1.9 * rear + (far ? 0.25 : 0), 0.9 * rear] : null, fx = hx - (far ? 1 : 0), fy = 0;
    let kx, ky;
    if (free) {
      const [a, bend] = free;
      kx = hx + Math.sin(a) * L1; ky = hy + Math.cos(a) * L1;
      const fa = a - bend * (front ? 1 : -1);
      fx = kx + Math.sin(fa) * L2; fy = ky + Math.cos(fa) * L2;
    } else {
      let dx = fx - hx, dy = fy - hy, d = Math.hypot(dx, dy);
      if (d > L1 + L2 - 0.01) { const k = (L1 + L2 - 0.01) / d; dx *= k; dy *= k; d = L1 + L2 - 0.01; fx = hx + dx; fy = hy + dy; }
      const a = d / 2, hgt = Math.sqrt(Math.max(0, L1 * L1 - a * a)), bulge = front ? 1 : -1;
      kx = hx + dx / 2 + bulge * (dy / d) * hgt; ky = hy + dy / 2 - bulge * (dx / d) * hgt;
    }
    ctx.strokeStyle = far ? '#a39a8a' : LEG_COLOUR; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
    ctx.fillStyle = HORN; ctx.beginPath(); ctx.ellipse(fx, fy - 0.6, 1.9, 1.3, 0, 0, TAU); ctx.fill();
  };
  leg(-15, false, true); leg(5, true, true);
  // the wool
  ctx.fillStyle = FUR; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.1;
  ctx.beginPath();
  for (const [x, y, r] of [[-14, bodyY, 8], [-5, bodyY - 2, 9.5], [5, bodyY - 1, 8.5], [-9, bodyY + 4, 7], [2, bodyY + 4, 7]]) fluff(ctx, x, y, r, 9, 0.16, x);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = FUR;
  ctx.beginPath(); ctx.ellipse(-4, bodyY + 1, 14, 7.5, 0, 0, TAU); ctx.fill();
  leg(-12, false, false); leg(8, true, false);
  // the head, the logo's own, on his neck
  // (a lamb's head is bigger for its body: headScale)
  const hs = S.headScale || 1, hx = 12 + (hs - 1) * 2, hy = bodyY - 9 + fallen * 4 - (hs - 1) * 5;
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(S.headRot || 0); ctx.scale(0.95 * hs, -0.95 * hs);
  drawHead(ctx, P);
  ctx.restore();
  ctx.restore();
  return [hx + 2, hy - 1]; // about where his eye is
}

/** A little woolly lamb, side on, bouncing. */
function lamb(ctx, x, y, s, t, k) {
  const b = Math.abs(Math.sin(t * 4 + k)) * 6 * s;
  ctx.save(); ctx.translate(x, y - b); ctx.scale(k % 2 ? -s : s, s);
  ctx.strokeStyle = '#6d6455'; ctx.lineWidth = 2;
  for (const lx of [-5, -2, 3, 6]) { ctx.beginPath(); ctx.moveTo(lx, -6); ctx.lineTo(lx, 0); ctx.stroke(); }
  ctx.fillStyle = '#fbf8f0'; ctx.beginPath(); fluff(ctx, 0, -9, 7, 8, 0.2, k); ctx.fill();
  ctx.fillStyle = '#3f3a33'; ctx.beginPath(); ctx.ellipse(8, -12, 3.2, 2.6, 0.3, 0, TAU); ctx.fill();
  ctx.restore();
}

export function createFinale() {
  let t = 0, done = false;
  const parts = []; // hearts, tears and milk
  const events = [];
  let fogCv = null;
  const said = new Set();
  const once = (key, fn) => { if (!said.has(key)) { said.add(key); fn(); } };

  function step(dt) {
    if (done) return;
    t += dt;
    if (t >= FINALE_TIME) done = true;
    for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; p.life -= dt; }
    for (let i = parts.length - 1; i >= 0; i--) if (parts[i].life <= 0) parts.splice(i, 1);
    // the sounds of it, for the game to play
    for (const [at, ev] of [[2, { type: 'hoof' }], [3.8, { type: 'thud', k: 0.4 }], [7, { type: 'hoof' }], [8.8, { type: 'hoof' }], [9.1, { type: 'thud', k: 0.5 }],
      [20.3, { type: 'thud', k: 0.35 }], [40, { type: 'thud', k: 0.3 }], [50.2, { type: 'chime' }], [89.7, { type: 'splash', k: 1 }], [90.6, { type: 'splash', k: 1 }]]) {
      if (t >= at) once('ev' + at, () => events.push(ev));
    }
  }

  /** Love hearts rising round (x, y), in the world. */
  const hearts = (x, y, n, spread = 60) => {
    for (let i = 0; i < n; i++) parts.push({ kind: 'heart', x: x + (Math.random() - 0.5) * spread, y: y - Math.random() * 30, vx: (Math.random() - 0.5) * 30, vy: -30 - Math.random() * 40, life: 2.5 + Math.random() * 1.5, s: 4 + Math.random() * 5, col: ['#ff4f7b', '#ff8fb1', '#ff2d5f', '#ffc2d6'][i % 4] });
  };

  function draw(ctx, W, H) {
    const now = performance.now() / 1000;
    ctx.save();
    ctx.setTransform(ctx.getTransform());
    // ---- the camera: where it looks and how much it sees, shot by shot ----
    let cx, cy, vh;
    const J = jeremyAt(t);
    if (t < 16.7) { cx = J.p[0] + 60; cy = J.p[1] - 40; vh = t < 9 ? 270 : lerp(270, 330, ramp(t, 9, 14)); }
    else if (t < 26.7) { cx = lerp(-60, -20, ramp(t, 16.7, 26.7)); cy = -60; vh = lerp(400, 330, ramp(t, 21.7, 26.7)); }
    else if (t < 36) { cx = 0; cy = -60; vh = 300; } // the close-up is drawn on its own below
    else if (t < 46.7) { cx = lerp(-10, -50, ramp(t, 42, 46)); cy = -50; vh = lerp(300, 200, ramp(t, 42, 46)); }
    else if (t < 60) { cx = lerp(-30, 0, ramp(t, 46.7, 50)); cy = -55; vh = lerp(260, 230, ramp(t, 50, 60)); }
    else {
      // pulling out, slowly then far
      const k = ramp(t, 60, 82);
      vh = 230 * Math.pow(9000 / 230, k);
      cx = lerp(0, 900, k); cy = lerp(-55, 600, k * k);
    }
    const z = H / vh;
    const sx = (x) => (x - cx) * z + W / 2, sy = (y) => (y - cy) * z + H / 2;

    // ---- the sky: grey in the mist, warm and bright once it's clear ----
    const clear = ramp(t, 44, 52);
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, mix('#7d8a99', '#5aa7e8', clear)); sky.addColorStop(1, mix('#c9d0d8', '#fde6c4', clear));
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // the sun, far off, and its rays
    {
      const p = 0.15, X = (2600 - cx) * z * p + W * 0.72, Y = (-3800 - cy) * z * p + H * 0.25;
      const r = Math.max(20, 900 * z * p);
      ctx.save(); ctx.globalAlpha = 0.25 + 0.75 * clear;
      ctx.translate(X, Y); ctx.rotate(now * 0.03);
      ctx.fillStyle = 'rgba(255,240,180,0.18)';
      for (let i = 0; i < 12; i++) { ctx.rotate(TAU / 12); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * 6, -r * 0.5); ctx.lineTo(r * 6, r * 0.5); ctx.fill(); }
      ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
      ctx.restore();
    }
    // distant ranges, further ones moving less
    for (const [p, col, base, amp, seed] of [[0.18, '#a9bccf', 2200, 2600, 1], [0.32, '#8da6bd', 2600, 2000, 2], [0.5, '#6f8ea6', 3000, 1500, 3]]) {
      ctx.fillStyle = mix(col, '#cfd6dd', 0.6 * (1 - clear));
      ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = -40; x <= W + 40; x += 20) {
        const wx = (x - W / 2) / (z * p) + cx;
        const wy = base - amp * (0.55 + 0.45 * Math.sin(wx / 900 + seed) * Math.sin(wx / 370 + seed * 2)) - Math.abs(Math.sin(wx / 160 + seed)) * amp * 0.15;
        ctx.lineTo(x, (wy - cy) * z * p + H / 2);
      }
      ctx.lineTo(W + 40, H); ctx.fill();
    }

    let mumX, mumY;
    // ---- love rays round Mum, once she's there ----
    mumX = t < 36 ? 300 : lerp(lerp(300, MUM_AT, ramp(t, 36, 41)), MUM_AT - 22, ramp(t, 53.3, 55.5)); mumY = surface(mumX);
    const rays = ramp(t, 46.7, 49) * (1 - ramp(t, 70, 76));
    if (rays > 0) {
      ctx.save(); ctx.translate(sx(mumX - 10), sy(mumY - 40)); ctx.rotate(now * 0.25);
      const R = Math.max(W, H) * 1.5;
      for (let i = 0; i < 16; i++) {
        ctx.rotate(TAU / 16);
        ctx.fillStyle = i % 2 ? `rgba(255,70,120,${0.22 * rays})` : `rgba(255,170,205,${0.22 * rays})`;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(R, -R * 0.12); ctx.lineTo(R, R * 0.12); ctx.fill();
      }
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 160 * z);
      glow.addColorStop(0, `rgba(255,200,220,${0.7 * rays})`); glow.addColorStop(1, 'rgba(255,200,220,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 160 * z, 0, TAU); ctx.fill();
      ctx.restore();
    }

    // ---- the mountain: valleys far below, the last spikes, the top ----
    // the valleys, a river and a lake
    ctx.fillStyle = '#6aa04f'; ctx.fillRect(0, sy(2600), W, H);
    ctx.strokeStyle = '#5db6e8'; ctx.lineWidth = Math.max(2, 90 * z);
    ctx.beginPath(); for (let x = 1500; x < 9000; x += 100) { const y = 2700 + Math.sin(x / 700) * 120; x === 1500 ? ctx.moveTo(sx(x), sy(y)) : ctx.lineTo(sx(x), sy(y)); } ctx.stroke();
    ctx.fillStyle = '#5db6e8'; ctx.beginPath(); ctx.ellipse(sx(-3200), sy(2750), 900 * z, 160 * z, 0, 0, TAU); ctx.fill();
    // the mountain itself: grey rock up high, green and wooded lower down
    const rock = ctx.createLinearGradient(0, sy(0), 0, sy(2600));
    rock.addColorStop(0, '#7b7166'); rock.addColorStop(0.45, '#857a68'); rock.addColorStop(0.75, '#6f8a52'); rock.addColorStop(1, '#5d8c45');
    ctx.fillStyle = rock;
    ctx.beginPath(); ctx.moveTo(sx(-5200), sy(2700));
    ctx.lineTo(sx(-2600), sy(1500)); ctx.lineTo(sx(-1700), sy(900));
    for (const [x, y] of SPIKES) { ctx.lineTo(sx(x - 60), sy(y + 260)); ctx.lineTo(sx(x - 26), sy(y + 4)); ctx.lineTo(sx(x + 26), sy(y + 4)); ctx.lineTo(sx(x + 60), sy(y + 260)); }
    ctx.lineTo(sx(EDGE - 40), sy(320)); ctx.lineTo(sx(EDGE), sy(surface(EDGE)));
    for (let x = EDGE; x <= 1700; x += 20) ctx.lineTo(sx(x), sy(surface(x)));
    ctx.lineTo(sx(1720), sy(60)); ctx.lineTo(sx(1900), sy(900)); ctx.lineTo(sx(2800), sy(1600)); ctx.lineTo(sx(5600), sy(2700));
    ctx.closePath(); ctx.fill();
    // woods on the lower slopes
    if (z < 0.4) {
      ctx.fillStyle = '#3f7a3a';
      for (let i = 0; i < 160; i++) {
        const side = i % 2 ? 1 : -1, d = (i * 37) % 100 / 100;
        const x = side > 0 ? lerp(2200, 5200, d) : lerp(-2300, -5000, d), y = side > 0 ? lerp(1250, 2650, d) : lerp(1350, 2650, d);
        const yy = y + ((i * 53) % 9) * 20;
        ctx.beginPath(); ctx.moveTo(sx(x), sy(yy - 90)); ctx.lineTo(sx(x + 35), sy(yy)); ctx.lineTo(sx(x - 35), sy(yy)); ctx.fill();
      }
    }
    // snow on the spikes, and the meadow on the top
    ctx.fillStyle = '#f2f6fa';
    for (const [x, y] of SPIKES) { ctx.beginPath(); ctx.moveTo(sx(x - 28), sy(y + 4)); ctx.lineTo(sx(x + 28), sy(y + 4)); ctx.lineTo(sx(x + 34), sy(y + 30)); ctx.lineTo(sx(x + 10), sy(y + 18)); ctx.lineTo(sx(x - 8), sy(y + 34)); ctx.lineTo(sx(x - 34), sy(y + 26)); ctx.fill(); }
    ctx.fillStyle = mix('#9fb7a0', '#7cc25a', clear);
    ctx.beginPath(); ctx.moveTo(sx(EDGE), sy(surface(EDGE)));
    for (let x = EDGE; x <= 1700; x += 20) ctx.lineTo(sx(x), sy(surface(x)));
    for (let x = 1700; x >= EDGE; x -= 20) ctx.lineTo(sx(x), sy(surface(x) + 22));
    ctx.fill();
    // the waterfall off the top's far side, down to the river
    if (t > 55) {
      const fx = sx(1712), top = sy(surface(1700) + 10), bot = sy(2700), w = Math.max(3, 60 * z);
      ctx.fillStyle = 'rgba(190,230,255,0.85)'; ctx.fillRect(fx - w / 2, top, w, bot - top);
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = Math.max(1, 6 * z);
      for (let i = 0; i < 5; i++) { const o = ((now * 0.6 + i / 5) % 1) * (bot - top); ctx.beginPath(); ctx.moveTo(fx - w * 0.3 + i * w * 0.15, top + o); ctx.lineTo(fx - w * 0.3 + i * w * 0.15, top + o + (bot - top) * 0.12); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(fx, bot, w * 2.2, w * 0.8, 0, 0, TAU); ctx.fill();
    }

    // ---- their home: a cottage, a paddock, flowers, trees, animals ----
    {
      const show = 1; // all there from the start, hidden by the mist
      ctx.globalAlpha = show;
      // trees
      for (const [x, s] of [[230, 1], [1150, 1.3], [1450, 0.9]]) {
        const y = surface(x);
        ctx.fillStyle = '#6b4a2b'; ctx.fillRect(sx(x - 5 * s), sy(y - 60 * s), 10 * s * z, 60 * s * z);
        ctx.fillStyle = '#3f8f3a'; ctx.beginPath(); ctx.arc(sx(x), sy(y - 75 * s), 36 * s * z, 0, TAU); ctx.fill();
        ctx.fillStyle = '#58a84a'; ctx.beginPath(); ctx.arc(sx(x - 10 * s), sy(y - 85 * s), 22 * s * z, 0, TAU); ctx.fill();
      }
      // the cottage
      const hx = 420, hy = surface(420) + 4;
      ctx.fillStyle = '#f3e6c9'; ctx.fillRect(sx(hx - 70), sy(hy - 80), 140 * z, 80 * z);
      ctx.fillStyle = '#b8483a'; ctx.beginPath(); ctx.moveTo(sx(hx - 84), sy(hy - 78)); ctx.lineTo(sx(hx), sy(hy - 140)); ctx.lineTo(sx(hx + 84), sy(hy - 78)); ctx.fill();
      ctx.fillStyle = '#8a6d4a'; ctx.fillRect(sx(hx + 30), sy(hy - 150), 14 * z, 40 * z);
      ctx.fillStyle = '#6b4a2b'; ctx.fillRect(sx(hx - 14), sy(hy - 46), 28 * z, 46 * z);
      ctx.fillStyle = '#9fd3f5'; for (const wx of [hx - 52, hx + 26]) ctx.fillRect(sx(wx), sy(hy - 62), 24 * z, 20 * z);
      ctx.fillStyle = 'rgba(230,230,230,0.6)'; for (let i = 0; i < 4; i++) { const k = (now * 0.25 + i / 4) % 1; ctx.beginPath(); ctx.arc(sx(hx + 37 + k * 30), sy(hy - 160 - k * 90), (8 + k * 14) * z, 0, TAU); ctx.fill(); }
      // the paddock's fence
      ctx.strokeStyle = '#8a6d4a'; ctx.lineWidth = Math.max(1, 4 * z);
      ctx.beginPath();
      for (let x = 520; x <= 1000; x += 40) { ctx.moveTo(sx(x), sy(surface(x))); ctx.lineTo(sx(x), sy(surface(x) - 30)); }
      for (const h of [12, 26]) { ctx.moveTo(sx(520), sy(surface(520) - h)); for (let x = 520; x <= 1000; x += 40) ctx.lineTo(sx(x), sy(surface(x) - h)); }
      ctx.stroke();
      // flowers
      for (let i = 0; i < 70; i++) {
        const x = -380 + ((i * 97) % 2000), y = surface(x) + 6 + ((i * 13) % 10);
        ctx.fillStyle = ['#ff6f91', '#ffd84d', '#ffffff', '#9f7aea'][i % 4];
        ctx.beginPath(); ctx.arc(sx(x), sy(y), Math.max(0.8, 3 * z), 0, TAU); ctx.fill();
      }
      // animals at play: lambs in the paddock, cows grazing, a pair of goats
      for (let i = 0; i < 6; i++) { const x = 570 + i * 70 + Math.sin(now * 0.5 + i) * 20; ctx.save(); lambTo(ctx, sx, sy, z, x, surface(x), now, i); ctx.restore(); }
      for (const [x, k] of [[1250, 0], [1380, 1]]) {
        ctx.save(); ctx.translate(sx(x), sy(surface(x) + 2)); ctx.scale(z * 1.3 * (k === 1 ? -1 : 1), z * 1.3);
        drawCritter(ctx, 'cow', now + k, Math.sin(now * 0.4 + k) > 0); ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
    // birds, once it's clear
    if (clear > 0) {
      ctx.strokeStyle = 'rgba(40,50,60,0.75)'; ctx.lineWidth = Math.max(1, 2.5 * z);
      for (let i = 0; i < 14; i++) {
        const bx = ((now * 60 + i * 530) % 6000) - 2500, by = -300 - (i % 5) * 260 - Math.sin(now + i) * 30, f = Math.sin(now * 6 + i) * 8;
        ctx.beginPath(); ctx.moveTo(sx(bx - 14), sy(by - f)); ctx.lineTo(sx(bx), sy(by)); ctx.lineTo(sx(bx + 14), sy(by - f)); ctx.stroke();
      }
    }

    // ---- Mum ----
    if (t > 16.7) {
      const seen = t < 26.7 ? 0.5 : 1;
      const reach = t > 42 && t < 47 ? ramp(t, 42, 44.5) : t > 53.5 ? ramp(t, 54.5, 56) * 0.8 : 0;
      ctx.save(); ctx.globalAlpha = seen;
      ctx.translate(sx(mumX), sy(mumY + 3)); ctx.scale(-z * 0.78, z * 0.78); ctx.translate(-50, -89);
      drawMumFigure(ctx, { hold: reach > 0 ? 'reach' : 'none', reach, lean: t > 50 && t < 53.3 ? 0.12 : 0 }, now);
      ctx.restore();
      if (t > 54 && t < 62 && Math.random() < 0.08) parts.push({ kind: 'tear', x: mumX - 22, y: mumY - 62, vx: -10, vy: 0, g: 300, life: 1, s: 2.2 });
    }

    // ---- Jeremy ----
    {
      const P = { a: 0, look: [0, 0], blink: 0, open: 0, mw: 1, mh: 1, roll: 0, bow: 0, sway: 0, ear: Math.sin(now * 2) * 0.05, smile: 0 };
      if (J.pant) { P.open = 0.25 + 0.15 * Math.sin(now * 9); P.mw = 0.8; P.mh = 0.7; }
      if (t > 23 && t < 26.7) { P.a = 0.35; P.look = [1, 0.8]; P.open = 0.15; }
      if (t > 36 && t < 46.7) { P.a = 0.5; P.look = [1, 0.6]; P.tear = 1; P.widen = 0.5; }
      if (t > 43) { P.a = 0.75; P.look = [1, 1]; P.cry = t - 43; P.open = ramp(t, 44.5, 46) * 0.7; P.mw = 1.3; P.mh = 0.7; P.widen = 0.3; }
      if (t > 46.7) { P.a = lerp(0.75, 0.1, ramp(t, 47, 48)) * Math.PI / 2; P.open = 0.5; P.smile = 1; P.cry = t - 43; }
      else P.a *= Math.PI / 2;
      if (t > 56) { P.blink = 0.8; P.open = 0; P.smile = 1; }
      const headRot = t > 23 && t < 46.7 ? -0.35 : 0;
      ctx.save(); ctx.translate(sx(J.p[0]), sy(J.p[1])); ctx.scale(z * 1.05, z * 1.05);
      const eye = drawGoat(ctx, { ...J, headRot, t }, P);
      ctx.restore();
      if (t > 43 && t < 62 && Math.random() < 0.12) parts.push({ kind: 'tear', x: J.p[0] + eye[0] * 1.05, y: J.p[1] + eye[1] * 1.05, vx: (Math.random() - 0.3) * 20, vy: -10, g: 300, life: 1, s: 2.4 });
    }
    // the photo, out of his pocket, held up for her to see
    if (t > 50 && t < 54.5) {
      const k = ramp(t, 50, 50.6) * (1 - ramp(t, 53.8, 54.5));
      const px = -MUM_AT + 10, py = surface(-MUM_AT) - 75 - k * 25;
      drawMumPhoto(ctx, sx(px), sy(py), 46 * z * k, 0, -0.12 + Math.sin(now * 3) * 0.03, now);
      once('photo-hearts', () => hearts(px, py, 10));
    }
    if (t > 53.3 && t < 66) { if (Math.random() < 0.25) hearts(-40, surface(-40) - 60, 1, 120); }

    // ---- hearts and tears ----
    for (const p of parts) {
      if (p.kind === 'heart') { ctx.globalAlpha = clamp(p.life); heart(ctx, sx(p.x), sy(p.y), p.s * z * 1.4, p.col); }
      else if (p.kind === 'tear') { ctx.globalAlpha = clamp(p.life * 2); ctx.fillStyle = '#9fd4ff'; ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), Math.max(1, p.s * z), 0, TAU); ctx.fill(); }
    }
    ctx.globalAlpha = 1;

    // ---- the mist ----
    drawFog(ctx, W, H, sx, sy, z, now, mumX, mumY);

    // ---- the close-up: deep into his eyes ----
    if (t > 26.7 && t < 36.3) {
      const k = ramp(t, 26.7, 27.4) * (1 - ramp(t, 35.7, 36.3));
      ctx.save(); ctx.globalAlpha = k;
      const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.7);
      g.addColorStop(0, '#dfe5ec'); g.addColorStop(1, '#8794a3');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const shake = ramp(t, 30.5, 31) * 0.12;
      const zk = ramp(t, 27, 34), zoom = lerp(1, 2.6, zk);
      const s = Math.min(W, H) / 34 * zoom;
      ctx.translate(W / 2 + Math.sin(now * 61) * shake * s * 0.5, H / 2 + Math.cos(now * 53) * shake * s * 0.3);
      ctx.scale(s, -s);
      ctx.translate(0, -lerp(-2.5, 1.4, zk));
      drawHead(ctx, { a: Math.PI / 2 * 0.97, look: [Math.sin(now * 40) * shake * 3, 0.5 + Math.cos(now * 37) * shake * 2], blink: t < 28 ? 0.3 : 0, open: 0, mw: 1, mh: 1, roll: 0, bow: 0, sway: 0, ear: 0, smile: 0, widen: ramp(t, 28.5, 30.5), tear: ramp(t, 32, 35.5) });
      ctx.restore();
    }

    // ---- The End ----
    if (t > 80 && t < 91) {
      const k = ramp(t, 80, 82) * (1 - ramp(t, 89.5, 90.5));
      ctx.save(); ctx.globalAlpha = k;
      const fs = Math.min(W * 0.14, H * 0.2);
      ctx.font = `italic 700 ${fs}px Georgia, "Times New Roman", serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = fs * 0.08; ctx.strokeStyle = 'rgba(40,30,50,0.8)'; ctx.strokeText('The End', W / 2, H * 0.4);
      ctx.fillStyle = '#fff8ec'; ctx.fillText('The End', W / 2, H * 0.4);
      ctx.restore();
    }

    // ---- and then a cow ----
    if (t > 86.5) {
      const s = H / 95;
      const walk = ramp(t, 86.5, 89.2);
      const x = lerp(-W * 0.25, W * 0.45, walk), y = H * 0.94;
      const leg = ramp(t, 89.3, 89.7);
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
      drawCritter(ctx, 'cow', walk < 1 ? now * 1.5 : 0, false, { leg });
      ctx.restore();
      if (t > 89.6 && t < 93) {
        // milk, everywhere
        for (let i = 0; i < 18; i++) {
          const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, v = (0.6 + Math.random()) * H * 1.4;
          parts.push({ kind: 'milk', sx: x + 2 * s, sy: y - 11 * s, x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: H * 1.2, life: 2, s: (0.012 + Math.random() * 0.03) * H });
        }
      }
      for (const p of parts) {
        if (p.kind !== 'milk') continue;
        ctx.fillStyle = '#fffef8'; ctx.beginPath(); ctx.arc(p.sx + p.x, p.sy + p.y, p.s, 0, TAU); ctx.fill();
      }
      const white = ramp(t, 90.3, 93.2);
      if (white > 0) {
        ctx.fillStyle = `rgba(255,254,248,${white})`; ctx.fillRect(0, 0, W, H);
        // the milk rising from the bottom
        ctx.fillStyle = '#fffef8'; ctx.fillRect(0, H * (1 - white * 1.2), W, H);
      }
    }
    // a soft fade in at the start
    if (t < 1.2) { ctx.fillStyle = `rgba(0,0,0,${1 - t / 1.2})`; ctx.fillRect(0, 0, W, H); }
    ctx.restore();

    function lambTo(ctx, sx, sy, z, x, y, now, i) { ctx.translate(sx(x), sy(y)); ctx.scale(z * 1.3, z * 1.3); lamb(ctx, 0, 0, 1, now, i); }
  }

  /** The mist: thick at the top, a gap that opens on her, then clearing. */
  function drawFog(ctx, W, H, sx, sy, z, now, mumX, mumY) {
    let d;
    if (t < 8) d = lerp(0.25, 0.6, ramp(t, 0, 8));
    else if (t < 21.7) d = lerp(0.6, 0.9, ramp(t, 8, 12));
    else if (t < 36) d = lerp(0.9, 0.6, ramp(t, 21.7, 26.7));
    else d = lerp(0.6, 0, ramp(t, 41, 50));
    if (d <= 0.01) return;
    const fw = Math.max(16, Math.round(W / 10)), fh = Math.max(10, Math.round(H / 10));
    if (!fogCv) fogCv = document.createElement('canvas');
    if (fogCv.width !== fw || fogCv.height !== fh) { fogCv.width = fw; fogCv.height = fh; }
    const f = fogCv.getContext('2d');
    f.globalCompositeOperation = 'source-over';
    f.clearRect(0, 0, fw, fh);
    f.fillStyle = `rgba(232,236,241,${d})`; f.fillRect(0, 0, fw, fh);
    // drifting banks of it, thicker and thinner
    for (let i = 0; i < 9; i++) {
      const x = ((now * (6 + i) * 0.6 + i * 37) % (fw * 1.6)) - fw * 0.3, y = fh * (0.15 + 0.1 * i) + Math.sin(now * 0.3 + i) * fh * 0.05, r = fw * (0.25 + 0.06 * (i % 3));
      const g = f.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(245,247,250,${0.35 * d})`); g.addColorStop(1, 'rgba(245,247,250,0)');
      f.fillStyle = g; f.fillRect(0, 0, fw, fh);
    }
    // the gap: a glimpse of her, then wider as she comes
    let gap = 0;
    if (t > 16.7 && t < 22) gap = Math.sin(ramp(t, 16.7, 22) * Math.PI) * 0.9;
    if (t > 36) gap = ramp(t, 36, 41);
    if (gap > 0) {
      f.globalCompositeOperation = 'destination-out';
      const gx = sx(mumX) / 10, gy = sy(mumY - 35) / 10, r = (40 + 50 * gap) * z / 10 * (t > 36 ? 2 : 1);
      const g = f.createRadialGradient(gx, gy, 0, gx, gy, r);
      g.addColorStop(0, `rgba(0,0,0,${0.85 * gap})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      f.fillStyle = g; f.fillRect(0, 0, fw, fh);
    }
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(fogCv, 0, 0, W, H); ctx.restore();
  }

  return {
    get t() { return t; },
    get done() { return done; },
    /** Sounds for the game to play since last asked. */
    events() { return events.splice(0); },
    step, draw,
    /** Skips on: to The End, then out. */
    skip() { if (t < 80) { t = 80; parts.length = 0; } else done = true; },
  };
}

export function mix(a, b, k) {
  const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`;
}
