// Jeremy's head in the title logo, come alive: a canvas over the logo's own head. A few seconds
// before his bleat in the title song he turns to face the player, sings the bleat's notes with
// his mouth wide open (in time with them), then rests, blinks slowly, bows a little and turns
// back to the logo's profile. Each time round it's a little different: how he turns, his mouth
// shapes, where he looks, his ears and beard. When the journey's been finished, his Mum is
// behind him.
//
// The head is drawn in its own units, y up (the logo draws it at translate(120 96) scale(7 -7)).
// In profile it's the logo's own shapes; facing the player, each shape has a front-view place,
// and a turn of `a` puts a feature at profile x * cos a + front x * sin a (the shapes as points
// on a head turning round), with the depth to draw them in order.

const LOOP = 368; // its length in sixteenths
const START = 80; // where the turn starts, in sixteenths (the bleat is at 98)
const SPAN = 68; // how long it all lasts, from START
// the bleat's notes, in sixteenths from START: [from, to, how wide, how high a note]
const NOTES = [[18, 30, 0.9, 0], [32, 35, 1, 1], [35, 44, 0.8, 0]];
const TAU = Math.PI * 2;

const FUR = '#f7f4ec', LINE = '#4a4339', HORN = '#25211d', EAR = '#e6dfd0', EYE = '#2b2622';
const MUM = { fur: '#f2eee6', line: '#4f4840', beard: '#bdb6aa', ear: '#e8d6cc' };

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const rnd = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/** A head's pose at u sixteenths into the animation (k: which time round, for its variety). */
function pose(u, k, now) {
  const P = { a: 0, look: [0, 0], blink: 0, open: 0, mw: 1, mh: 1, roll: 0, bow: 0, sway: 0, ear: 0, smile: 0 };
  if (u < 0 || u >= SPAN) return P;
  const r = rnd(1 + k * 7919);
  for (let i = 0; i < 5; i++) r();
  const turnAt = 1 + r() * 4, turnLen = 9 + r() * 8, style = Math.floor(r() * 3), amount = 0.82 + r() * 0.18;
  const backAt = 56 + r() * 2, backLen = 8 + r() * 4;
  const glance = r() < 0.6 ? (r() < 0.5 ? 1 : -1) : 0, dreamy = r() < 0.4, rollAmp = 0.03 + r() * 0.07, rollF = 1.2 + r() * 1.5;
  const shapes = NOTES.map(() => [[0.75, 1.05], [1.15, 0.95], [1.35, 0.6], [0.95, 1.2]][Math.floor(r() * 4)]);
  const bowDepth = 0.45 + r() * 0.5, earAmp = 0.12 + r() * 0.15, earF = 2 + r() * 2;
  // the turn round to face the player, and back
  let t = (u - turnAt) / turnLen;
  let a = style === 1 ? (t < 0.45 ? ease(t / 0.45) * 0.45 : t < 0.6 ? 0.45 : 0.45 + ease((t - 0.6) / 0.4) * 0.55)
    : style === 2 ? ease(t) + Math.sin(clamp(t) * Math.PI) * 0.12 * (t > 0.5 ? 1 : 0) : ease(t);
  a = clamp(a, 0, 1.12) * amount;
  if (u > backAt) a *= 1 - ease((u - backAt) / backLen);
  P.a = a * Math.PI / 2;
  // everything that moves fades in with the turn and out as he's back in profile
  const env = clamp(u / 4) * (1 - ease((u - backAt) / backLen));
  // looking at the player before turning, round about while he sings
  P.look = [glance * clamp(u / 2) * (1 - clamp((u - turnAt - 2) / 3)), 0];
  if (u > 14 && u < 46) P.look = [Math.sin(now * 0.9 + k) * 0.6, Math.cos(now * 1.3 + k * 2) * 0.3 + 0.2];
  // singing: the mouth opens on each note, wobbles with it, closes at its end; up on the high note
  for (let i = 0; i < NOTES.length; i++) {
    const [from, to, wide, high] = NOTES[i];
    if (u >= from - 0.5 && u < to) {
      const at = clamp((u - from + 0.5) / 1), end = clamp((to - u) / 0.8);
      P.open = wide * at * end * (0.9 + 0.1 * Math.sin(now * 31));
      [P.mw, P.mh] = shapes[i];
      P.bow = high ? -0.35 : -0.1;
      if (dreamy && i === 0) P.blink = 0.55;
    }
  }
  if (u >= 18 && u < 44) P.roll = Math.sin(now * rollF * TAU / 2) * rollAmp;
  // resting: a smile, a slow blink, a little bow
  if (u >= 44) P.smile = clamp((u - 44) / 2) * (1 - ease((u - backAt) / backLen));
  if (u >= 45.5 && u < 50) P.blink = Math.sin(clamp((u - 45.5) / 4.5) * Math.PI);
  if (u >= 49 && u < 58) P.bow = Math.sin(clamp((u - 49) / 8) * Math.PI) * bowDepth;
  P.ear = Math.sin(now * earF) * earAmp * env;
  P.sway = Math.sin(now * 2.3 + k) * 0.5 * env;
  return P;
}

/** Draws a head in a pose, in head units (y up), at the canvas's current transform. */
export function drawHead(ctx, P, mum = false) {
  const s = Math.sin(P.a), c = Math.cos(P.a);
  const fur = mum ? MUM.fur : FUR, line = mum ? MUM.line : LINE, ear = mum ? MUM.ear : EAR;
  // a feature's x: its profile x turned round to its front-view x
  const X = (xp, xf) => xp * c + xf * s;
  const depth = (xp, xf) => xp * s - xf * c;
  const ell = (x, y, rx, ry, rot = 0) => { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU); };
  ctx.save();
  // the bow and the roll: nose down in profile, a nod facing the player
  ctx.translate(0, -P.bow * 0.6 * s);
  ctx.rotate(P.roll - P.bow * 0.32 * c);
  ctx.scale(1, 1 - P.bow * 0.08 * s);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  const jaw = P.open * 2.1 * P.mh; // how far the open mouth drops the chin
  // horns: behind everything, splaying out as he faces the player
  const horn = (side) => {
    const pts = [[-0.2, 3.4], [-3.5, 9.2], [-8.6, 8.4], [-4.6, 7.6], [-2.8, 2.6]];
    const q = pts.map(([x, y], i) => [X(x, -side * (1.1 + 0.2 * -x + (i === 3 ? 0.4 : 0))), y]);
    ctx.fillStyle = HORN;
    ctx.beginPath(); ctx.moveTo(...q[0]); ctx.quadraticCurveTo(...q[1], ...q[2]); ctx.quadraticCurveTo(...q[3], ...q[4]); ctx.closePath(); ctx.fill();
    if (s > 0.2) { ctx.strokeStyle = HORN; ctx.lineWidth = 1.5 * s; ctx.stroke(); }
  };
  horn(-1); horn(1);
  // an ear (side 1: the near one in profile)
  const earAt = (side) => {
    const xp = -4.2, xf = -side * 4.6, y = lerp(1.5, 1.2, s);
    const rot = lerp(20, 28, s) * Math.PI / 180 * (side > 0 || s < 0.5 ? 1 : -1) + P.ear * side;
    ctx.fillStyle = side > 0 ? ear : ear; ell(X(xp, xf), y, 3, 1.3, side > 0 ? rot : -rot + (1 - s) * 0); ctx.fill();
    if (s > 0.3) { ctx.strokeStyle = line; ctx.lineWidth = 0.35; ctx.stroke(); }
  };
  if (depth(-4.2, 4.6) < 0) earAt(-1);
  if (depth(-4.2, -4.6) < 0) earAt(1);

  // the beard: the logo's in profile, a tuft under the chin facing the player; it sways
  const BP = [[4.5, -3.5], [4.6, -9], [1.6, -12.5], [0.4, -9.5], [-0.6, -11], [-1.6, -6], [-1.5, -2.5]];
  const BF = [[1.3, -4.8], [1.5, -9], [0.25, -12.8], [-0.1, -10.6], [-0.6, -11.8], [-1.6, -8], [-1.3, -4.8]];
  const beard = BP.map(([xp, yp], i) => {
    const [xf, yf] = BF[i];
    let y = lerp(yp, yf, s) - jaw * (0.4 + 0.6 * s), x = X(xp, xf);
    // hers is a little one
    if (mum) { const top = lerp(-3.5, -4.8, s); y = top + (y - top) * 0.55; }
    return [x + P.sway * clamp((-y - 4) / 8), y];
  });
  const shape = () => {
    ctx.beginPath(); ctx.moveTo(...beard[0]); ctx.quadraticCurveTo(...beard[1], ...beard[2]); ctx.quadraticCurveTo(...beard[3], ...beard[4]); ctx.quadraticCurveTo(...beard[5], ...beard[6]); ctx.closePath();
  };
  const skull = () => ell(0, lerp(0, 0.5, s), Math.hypot(5.6 * c, 4.5 * s), lerp(4.2, 4.3, s));
  const mx = X(5, 0), my = lerp(-1.4, -2.5, s), mrx = Math.hypot(4.3 * c, 2.7 * s), mry = lerp(2.9, 3.2, s);
  const muzzle = () => ell(mx, my, mrx, mry, 0);
  // the chin: drops with the open mouth
  const chinY = my - mry * 0.55 - jaw, chin = () => ell(X(6, 0), chinY, Math.hypot(2.6 * c, 1.9 * s), 1.4);
  // the outline, then the fur over it, so the head reads as one shape
  ctx.fillStyle = line; ctx.strokeStyle = line; ctx.lineWidth = 0.7;
  for (const f of [shape, skull, muzzle, chin]) { f(); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = mum ? MUM.beard : fur; shape(); ctx.fill();
  ctx.fillStyle = fur; for (const f of [skull, muzzle, chin]) { f(); ctx.fill(); }

  // the mouth: a smile at rest; open wide to sing (teeth, tongue)
  const mox = X(7.2, 0), moy = lerp(-3.1, -4.6, s);
  if (P.open > 0.02) {
    const rx = (0.8 + 1.5 * s) * P.mw * (0.6 + 0.4 * P.open), ry = Math.max(0.15, jaw * 0.62 + 0.2);
    const cy = moy - ry * 0.75;
    ctx.fillStyle = '#5a1f1f'; ell(mox, cy, rx, ry); ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 0.3; ctx.stroke();
    ctx.save(); ell(mox, cy, rx, ry); ctx.clip();
    ctx.fillStyle = '#e86b7a'; ell(mox, cy - ry * 0.9, rx * 0.8, ry * 0.55); ctx.fill();
    ctx.fillStyle = '#fffbea'; ctx.fillRect(mox - rx * 0.7, cy + ry - 0.55, rx * 1.4, 0.55);
    ctx.restore();
  } else if (s > 0.15 || P.smile > 0 || mum) {
    ctx.strokeStyle = line; ctx.lineWidth = 0.35; ctx.globalAlpha = mum ? 1 : clamp(s * 2);
    const w = (0.5 + 1.1 * s) * (1 + (mum ? 0.25 : P.smile * 0.3));
    ctx.beginPath(); ctx.moveTo(mox - w, moy + 0.2 + (P.smile + (mum ? 1 : 0)) * 0.3);
    ctx.quadraticCurveTo(mox, moy - 0.5 - (P.smile + (mum ? 1 : 0)) * 0.5, mox + w * (1 - 0.6 * c), moy + 0.2 + (P.smile + (mum ? 1 : 0)) * 0.3);
    ctx.stroke(); ctx.globalAlpha = 1;
    if (mum) {
      // her big teeth, grinning at the camera
      ctx.fillStyle = '#fffbea'; ctx.strokeStyle = '#bdb39c'; ctx.lineWidth = 0.15;
      for (let i = -1.5; i <= 1.5; i++) { const tx = mox + i * 0.55 * (0.5 + 0.5 * s) + c * 0.6; ctx.fillRect(tx - 0.25, moy - 0.55, 0.5, 0.7); ctx.strokeRect(tx - 0.25, moy - 0.55, 0.5, 0.7); }
    }
  }
  // the nose: the logo's in profile, a pad with nostrils facing the player
  ctx.fillStyle = EYE;
  const nx = X(8.9, 0), ny = lerp(-1.2, -3.2, s);
  ell(nx, ny, lerp(1.1, 1.3, s), lerp(1.3, 0.75, s)); ctx.fill();
  if (s > 0.4) { ctx.fillStyle = '#000'; for (const d of [-0.45, 0.45]) { ell(nx + d, ny - 0.1, 0.22, 0.3); ctx.fill(); } }

  // the eyes (side 1: the near one in profile)
  const eye = (side) => {
    const xp = 1.8, xf = -side * 1.9;
    if (depth(xp, xf) < -0.3) return;
    const ex = X(xp, xf), ey = lerp(1.4, 1.5, s);
    const open = 1 - P.blink;
    const white = clamp((s - 0.3) / 0.4);
    ctx.save(); ctx.translate(ex, ey); ctx.scale(1, Math.max(0.08, open));
    const wide = 1 + 0.45 * (P.widen || 0);
    if (white > 0) {
      ctx.globalAlpha = white;
      ctx.fillStyle = '#fff'; ell(0, 0, 0.95 * wide, 1.1 * wide); ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 0.25; ctx.stroke();
      ctx.globalAlpha = 1;
    }
    const pr = lerp(1, 0.62, white) * (1 - 0.22 * (P.widen || 0)), lx = P.look[0] * 0.35 * white + (1 - white) * P.look[0] * 0.15, ly = P.look[1] * 0.35 * white;
    ctx.fillStyle = EYE; ell(lx, ly, pr, pr); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.8; ell(lx + 0.3, ly + 0.4, 0.35, 0.35); ctx.fill(); ctx.globalAlpha = 1;
    ctx.restore();
    if (P.tear && side < 0) {
      // a tear welling up in this eye; then tears running down (cry: seconds of crying)
      const wet = clamp(P.tear);
      ctx.fillStyle = 'rgba(150,205,255,0.9)'; ctx.strokeStyle = 'rgba(70,130,200,0.8)'; ctx.lineWidth = 0.12;
      ell(ex - 0.2, ey - 1.05 * wide, 0.35 + 0.35 * wet, 0.25 + 0.4 * wet); ctx.fill(); ctx.stroke();
    }
    if (P.cry > 0) {
      for (let i = 0; i < 3; i++) {
        const k = (P.cry * 1.6 + i / 3) % 1;
        ctx.fillStyle = `rgba(150,205,255,${0.9 * (1 - k)})`;
        const dx = ex + side * (0.3 + k * 0.8), dy = ey - 1.2 - k * 6;
        ctx.beginPath(); ctx.moveTo(dx, dy + 0.5); ctx.quadraticCurveTo(dx + 0.35, dy - 0.1, dx, dy - 0.35); ctx.quadraticCurveTo(dx - 0.35, dy - 0.1, dx, dy + 0.5); ctx.fill();
      }
    }
    if (P.blink > 0.6) { ctx.strokeStyle = line; ctx.lineWidth = 0.3; ctx.beginPath(); ctx.moveTo(ex - 0.9, ey); ctx.quadraticCurveTo(ex, ey - 0.4, ex + 0.9, ey); ctx.stroke(); }
    if (mum) {
      // her glasses and lashes
      ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 0.3; ell(ex, ey, 1.55, 1.55); ctx.stroke();
      ctx.strokeStyle = EYE; ctx.lineWidth = 0.22;
      for (const a of [0.5, 0.95, 1.4]) { const aa = side > 0 ? a : Math.PI - a; ctx.beginPath(); ctx.moveTo(ex + Math.cos(aa) * 1.1, ey + Math.sin(aa) * 1.15 * open); ctx.lineTo(ex + Math.cos(aa) * 1.6, ey + Math.sin(aa) * 1.7 * open); ctx.stroke(); }
    }
  };
  eye(-1); eye(1);
  if (mum && s > 0.4) { ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 0.3; ctx.beginPath(); ctx.moveTo(X(1.8, 0.4), 1.6); ctx.lineTo(X(1.8, -0.4), 1.6); ctx.stroke(); }
  if (depth(-4.2, -4.6) >= 0) earAt(1);
  if (depth(-4.2, 4.6) >= 0) earAt(-1);
  if (mum) {
    // her straw hat, with a flower
    ctx.fillStyle = '#e8c872'; ctx.strokeStyle = line; ctx.lineWidth = 0.4;
    ell(X(-0.5, 0), 4.2, lerp(7.5, 6.5, s), lerp(1.6, 1.3, s), -0.08 * c); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(X(-0.8, 0), 4.6, lerp(4.2, 3.8, s), 3.2, 0, 0, Math.PI); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e05a7a'; ctx.fillRect(X(-0.8, 0) - lerp(4.1, 3.7, s), 4.6, lerp(8.2, 7.4, s), 0.9);
    const fx = X(2, -2.2), fy = 5.6;
    ctx.fillStyle = '#ff8fab'; for (let i = 0; i < 5; i++) { const q = i * TAU / 5; ell(fx + Math.cos(q) * 0.8, fy + Math.sin(q) * 0.8, 0.6, 0.6); ctx.fill(); }
    ctx.fillStyle = '#ffd84d'; ell(fx, fy, 0.5, 0.5); ctx.fill();
  }
  ctx.restore();
}

/**
 * Brings the head in a logo (an element holding the logo's SVG) to life. `clock()` is where the
 * title song is, in sixteenths (null when it isn't playing: then he keeps his own time).
 * `mum`: his Mum is behind him. Stops by itself when the logo leaves the page.
 */
export function animateLogo(wrap, { clock = () => null, mum = false } = {}) {
  const svg = wrap.querySelector('svg');
  const head = svg && svg.querySelector('.lg-head');
  if (!head) return;
  wrap.style.position = 'relative';
  const cv = document.createElement('canvas');
  cv.className = 'logo-head';
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:absolute;pointer-events:none;';
  wrap.appendChild(cv);
  const ctx = cv.getContext('2d');
  const t0 = performance.now();
  // the canvas covers the logo's head and room around it (in the SVG's units), inside the
  // SVG's own box so it never makes the card any bigger
  const X0 = 0, Y0 = 0, W = 320, H = 190;
  let raf = 0, sung = -1, lastPos = null;
  // he doesn't sing every time round: not the first time, nor the second, but the third to the
  // sixth (at random), then every 3 to 10 times
  let lastSing = 2 + Math.floor(Math.random() * 4);
  const singing = new Set([lastSing]);
  const sings = (k) => { while (lastSing < k) singing.add(lastSing += 3 + Math.floor(Math.random() * 8)); return singing.has(k); };
  const frame = () => {
    if (!wrap.isConnected) { cancelAnimationFrame(raf); return; }
    raf = requestAnimationFrame(frame);
    const now = (performance.now() - t0) / 1000;
    // he sings only with the song: no song (music off, sound off, not started), no singing
    let p = clock();
    if (p == null || !isFinite(p)) p = null; else if (lastPos == null) sung = Math.floor((p - START) / LOOP) - 1;
    lastPos = p;
    if (typeof window !== 'undefined' && window.jeremy && window.jeremy.logoAt != null) p = window.jeremy.logoAt;
    if (p == null) p = START - 1;
    const k = Math.floor((p - START) / LOOP), u = p - START - k * LOOP;
    // the end of a song that started before the logo showed: only once he's sung this time round
    const forced = window.jeremy?.logoAt != null;
    const live = k >= 0 && u < SPAN && (forced || (sings(k) && (u < 30 || sung >= k)));
    if (live && u < 30) sung = Math.max(sung, k);
    const on = live || mum;
    head.style.visibility = on ? 'hidden' : '';
    cv.style.display = on ? '' : 'none';
    if (!on) return;
    // the card is zoomed (CSS zoom), so the screen's boxes are divided by that zoom to get
    // the wrap's own CSS pixels; the canvas's pixels follow the screen
    const r = svg.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
    const z = wrap.offsetWidth ? wr.width / wrap.offsetWidth : 1;
    const sc = r.width / z / 560, dpr = Math.min(2, window.devicePixelRatio || 1) * z;
    const cw = Math.round(W * sc * dpr), ch = Math.round(H * sc * dpr);
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    Object.assign(cv.style, { left: `${(r.left - wr.left) / z + X0 * sc}px`, top: `${(r.top - wr.top) / z + Y0 * sc}px`, width: `${W * sc}px`, height: `${H * sc}px` });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    const P = live ? pose(u, k, now) : pose(-1, 0, now);
    ctx.setTransform(sc * dpr * 7, 0, 0, -sc * dpr * 7, sc * dpr * (120 - X0), sc * dpr * (96 - Y0));
    if (mum) {
      // Mum, just behind him, turning to watch him sing, and always grinning
      ctx.save(); ctx.translate(-11.5, 1.6); ctx.scale(0.76, 0.76);
      drawHead(ctx, { ...pose(-1, 0, now), a: P.a * 0.55, look: [0.6, 0.2], roll: P.roll * 0.5, sway: P.sway * 0.6, ear: P.ear * 0.7, bow: P.bow * 0.5 }, true);
      ctx.restore();
    }
    drawHead(ctx, P);
  };
  raf = requestAnimationFrame(frame);
}
