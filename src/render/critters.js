// The other animals of the mountains, drawn in code. All face +x and stand on y = 0, with
// y pointing down (canvas style): the caller sets up the transform. Sizes are in world units,
// where Jeremy is about 45 long. `t` is a clock for walking, flapping and chewing.

const TAU = Math.PI * 2;
function ellipse(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, TAU); }
function line(ctx, pts) { ctx.beginPath(); ctx.moveTo(...pts[0]); for (const p of pts.slice(1)) ctx.lineTo(...p); }

/** Four legs walking: x positions of hips, leg length, colours. */
function legs(ctx, xs, top, len, t, col, hoof, w = 2.4) {
  ctx.lineCap = 'round';
  xs.forEach((x, i) => {
    const a = Math.sin(t * 6 + i * 1.7) * 0.35;
    const fx = x + Math.sin(a) * len, fy = top + Math.cos(a) * len;
    ctx.strokeStyle = col; ctx.lineWidth = w; line(ctx, [[x, top], [fx, fy]]); ctx.stroke();
    if (hoof) { ctx.strokeStyle = hoof; ctx.lineWidth = w; line(ctx, [[fx, fy - 1.2], [fx, fy]]); ctx.stroke(); }
  });
}

/**
 * The mighty eagle, from Biplanes 2026: centred on its body, facing +x. `flap` is the wing
 * angle from -1 (down) to 1 (up); 0.15 is a glide. `beak` opens it for a screech.
 * Drawn about 23 across; scale it up. `condor`: black, with a white ruff and a bald head.
 */
export function drawEagle(ctx, { flap = 0.15, beak = 0, condor = false } = {}) {
  const c = condor ? { body: '#1d1a19', wing: '#26221f', tip: '#141110', head: '#c98b7a', beak: '#d9cdb8', ruff: '#f2efe8' } :
    { body: '#5b3a1e', wing: '#6e4724', tip: '#3a2412', head: '#f5f1e6', beak: '#f2b232' };
  const wing = (shade, back) => {
    ctx.save();
    ctx.translate(back ? 1.5 : -0.5, -1);
    ctx.scale(1, flap * (back ? 0.85 : 1) || 0.05);
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(-3.5, 0); ctx.lineTo(3.5, 0);
    ctx.quadraticCurveTo(7.5, -9, 4.5, -19);
    for (let i = 0; i < 5; i++) {
      const a = -1.25 - i * 0.16, r = 6.5 - i * 0.4;
      const bx = 4.2 - i * 2.4, by = -18.5 + i * 1.3;
      ctx.lineTo(bx + Math.cos(a) * r * 0.25, by + Math.sin(a) * r * 0.5);
      ctx.lineTo(bx - 1.6, by + 1.2);
    }
    ctx.quadraticCurveTo(-9, -7, -3.5, 0);
    ctx.fill();
    ctx.fillStyle = condor ? 'rgba(255,255,255,0.35)' : 'rgba(255,240,210,0.13)';
    ctx.beginPath(); ctx.moveTo(3.5, 0); ctx.quadraticCurveTo(7.5, -9, 4.5, -19); ctx.quadraticCurveTo(4, -9, 0, -1); ctx.fill();
    ctx.restore();
  };
  wing(c.tip, true);
  ctx.fillStyle = condor ? c.body : '#f5f1e6';
  ctx.beginPath(); ctx.moveTo(-6, -0.6); ctx.lineTo(-11.5, -2); ctx.lineTo(-11.5, 1.8); ctx.lineTo(-6, 1); ctx.fill();
  ctx.fillStyle = c.body; ellipse(ctx, -1, 0, 6.5, 2.6, -0.05); ctx.fill();
  ctx.strokeStyle = c.beak; ctx.lineWidth = 0.5;
  line(ctx, [[0, 2.2], [-1, 3.6], [0, 4.2]]); ctx.stroke();
  if (condor) { ctx.fillStyle = c.ruff; ellipse(ctx, 3.6, -0.6, 1.6, 2.2); ctx.fill(); }
  ctx.fillStyle = c.head; ellipse(ctx, 4.4, -0.8, 1.8, 1.8); ctx.fill();
  ellipse(ctx, 6.2, -1.4, 2.6, 2.1); ctx.fill();
  ctx.fillStyle = c.beak;
  if (beak > 0) {
    ctx.fillStyle = '#7a1f1f'; ctx.beginPath(); ctx.moveTo(7.9, -0.9); ctx.lineTo(10.2, -0.6 + beak * 1.4); ctx.lineTo(7.8, 0); ctx.fill();
    ctx.fillStyle = c.beak;
    ctx.beginPath(); ctx.moveTo(7.8, -0.4); ctx.lineTo(9.6, 0.4 + beak * 1.6); ctx.lineTo(7.8, 0.4); ctx.fill();
  }
  ctx.beginPath(); ctx.moveTo(7.9, -1.9); ctx.quadraticCurveTo(10.6, -1.6, 9.7, 0.6); ctx.lineTo(8.8, -0.3); ctx.lineTo(7.8, -0.2); ctx.fill();
  ctx.fillStyle = '#1b1715'; ellipse(ctx, 7, -2, 0.42, 0.42); ctx.fill();
  ctx.strokeStyle = '#6b5a3a'; ctx.lineWidth = 0.4; line(ctx, [[6, -2.9], [7.9, -2.3]]); ctx.stroke();
  wing(c.wing, false);
}

/** A brown and white Swiss cow with a bell. */
function cow(ctx, t, eat, pose = {}) {
  const leg = pose.leg || 0;
  // a hind leg cocked up and out behind (to spray)
  legs(ctx, leg > 0 ? [-10, 12, 16] : [-14, -10, 12, 16], -16, 15, eat ? 0 : t, '#e9e4da', '#3b302a', 3.4);
  if (leg > 0) {
    const kx = -14 - 8 * leg, ky = -10 - 4 * leg, fx = -16 - 12 * leg, fy = -1 - 8 * leg;
    ctx.strokeStyle = '#e9e4da'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    line(ctx, [[-14, -16], [kx, ky], [fx, fy]]); ctx.stroke();
    ctx.fillStyle = '#3b302a'; ellipse(ctx, fx, fy, 2, 1.6); ctx.fill();
  }
  ctx.fillStyle = '#f4f1ea'; ctx.beginPath(); ctx.roundRect(-20, -34, 40, 20, 9); ctx.fill();
  ctx.fillStyle = '#8a4b26'; ellipse(ctx, -8, -28, 7, 5, 0.3); ctx.fill(); ellipse(ctx, 8, -22, 6, 4, -0.4); ctx.fill();
  ctx.fillStyle = '#eda3a8'; ellipse(ctx, 2, -13, 5, 3); ctx.fill();
  for (const ux of [-1.5, 1.5, 4.5]) { ellipse(ctx, ux, -10.5, 0.9, 1.6 + leg); ctx.fill(); } // the teats
  const hy = eat ? -8 + Math.sin(t * 5) : -30;
  ctx.fillStyle = '#f4f1ea'; ellipse(ctx, 24, hy, 6, 6.5); ctx.fill();
  ctx.fillStyle = '#eda3a8'; ellipse(ctx, 28, hy + 4, 4.5, 3.5); ctx.fill();
  ctx.fillStyle = '#e7dcc0'; line(ctx, [[20, hy - 5], [17, hy - 10], [22, hy - 6]]); ctx.fill();
  ctx.fillStyle = '#1b1715'; ellipse(ctx, 26, hy - 2, 0.9, 0.9); ctx.fill();
  // the bell
  ctx.fillStyle = '#d9a52a'; ctx.beginPath(); ctx.moveTo(18, hy + 5); ctx.lineTo(15.5, hy + 11); ctx.lineTo(20.5, hy + 11); ctx.fill();
  ctx.strokeStyle = '#7a1f1f'; ctx.lineWidth = 1.2; line(ctx, [[18, hy + 1], [18, hy + 5]]); ctx.stroke();
  ctx.strokeStyle = '#f4f1ea'; ctx.lineWidth = 1.2; line(ctx, [[-20, -32], [-24 + Math.sin(t * 3) * 2, -18]]); ctx.stroke();
}

function bear(ctx, t, eat) {
  legs(ctx, [-16, -11, 11, 16], -20, 18, eat ? 0 : t * 0.7, '#4a3020', '#2a1a10', 7);
  ctx.fillStyle = '#5a3a24';
  ellipse(ctx, 0, -32, 25, 16); ctx.fill();
  ellipse(ctx, 10, -42, 11, 8); ctx.fill(); // the hump
  const hy = eat ? -14 : -32;
  ellipse(ctx, 27, hy, 9, 8); ctx.fill();
  ellipse(ctx, 22, hy - 7, 3, 3); ctx.fill();
  ctx.fillStyle = '#8a6a4a'; ellipse(ctx, 34, hy + 2, 5, 4); ctx.fill();
  ctx.fillStyle = '#1b1715'; ellipse(ctx, 38, hy + 1, 1.6, 1.4); ctx.fill(); ellipse(ctx, 29, hy - 3, 1, 1); ctx.fill();
}

function moose(ctx, t, eat) {
  legs(ctx, [-14, -10, 12, 16], -30, 30, eat ? 0 : t * 0.8, '#3a2618', '#1d130c', 3.2);
  ctx.fillStyle = '#4a3020'; ellipse(ctx, 0, -40, 22, 12); ctx.fill(); ellipse(ctx, 10, -47, 10, 7); ctx.fill();
  const hy = eat ? -14 : -54;
  ctx.save(); ctx.translate(26, hy);
  ctx.fillStyle = '#4a3020'; ellipse(ctx, 4, 2, 9, 5, 0.3); ctx.fill();
  ctx.fillStyle = '#c9b08a';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(-2, -8 + s, 10, 4, s * 0.4 - 0.2, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#1b1715'; ellipse(ctx, 3, -1, 1, 1); ctx.fill();
  ctx.restore();
}

function llama(ctx, t, eat) {
  legs(ctx, [-9, -6, 7, 10], -18, 18, eat ? 0 : t, '#efe5d2', '#5a4a3a', 2.6);
  ctx.fillStyle = '#f2e8d6'; ellipse(ctx, 0, -24, 14, 8); ctx.fill();
  ctx.fillStyle = '#c94c4c'; ctx.fillRect(-6, -32, 12, 5); ctx.fillStyle = '#e8b528'; ctx.fillRect(-6, -29, 12, 1.5);
  const nk = eat ? 0.9 : 0;
  ctx.strokeStyle = '#f2e8d6'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  line(ctx, [[10, -26], [14 + nk * 6, -46 + nk * 36]]); ctx.stroke();
  const hx = 16 + nk * 6, hy = -48 + nk * 36;
  ctx.fillStyle = '#f2e8d6'; ellipse(ctx, hx, hy, 5, 3.5, 0.2); ctx.fill();
  ctx.fillStyle = '#f2e8d6'; line(ctx, [[hx - 3, hy - 2], [hx - 4, hy - 8], [hx - 1, hy - 3]]); ctx.fill();
  ctx.fillStyle = '#1b1715'; ellipse(ctx, hx + 1, hy - 1, 0.8, 0.8); ctx.fill();
}

function camel(ctx, t, eat) {
  legs(ctx, [-12, -8, 10, 14], -30, 30, eat ? 0 : t * 0.7, '#c9a26a', '#8a6a3a', 3.4);
  ctx.fillStyle = '#d2ab72';
  ellipse(ctx, 0, -38, 20, 10); ctx.fill();
  ellipse(ctx, -4, -48, 9, 9); ctx.fill(); // the hump
  ctx.strokeStyle = '#d2ab72'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  const hy = eat ? -10 : -54;
  line(ctx, [[16, -38], [26, -36 + (hy + 36) * 0.5], [30, hy]]); ctx.stroke();
  ctx.fillStyle = '#d2ab72'; ellipse(ctx, 33, hy, 6, 3.5, 0.2); ctx.fill();
  ctx.fillStyle = '#1b1715'; ellipse(ctx, 32, hy - 1.5, 0.8, 0.8); ctx.fill();
  // a saddle blanket
  ctx.fillStyle = '#2f6db3'; ctx.fillRect(-12, -46, 14, 6); ctx.fillStyle = '#e8b528'; ctx.fillRect(-12, -41, 14, 1.4);
}

function crane(ctx, t) {
  // flying: long neck forward, legs trailing, slow deep wingbeats
  const f = Math.sin(t * 4);
  ctx.strokeStyle = '#1b1715'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
  line(ctx, [[-8, 0], [-22, 1]]); ctx.stroke();
  ctx.strokeStyle = '#f5f3ee'; ctx.lineWidth = 3; line(ctx, [[0, 0], [14, -1]]); ctx.stroke();
  ctx.fillStyle = '#f5f3ee'; ellipse(ctx, -2, 0, 8, 3); ctx.fill();
  ctx.fillStyle = '#d7261e'; ellipse(ctx, 15, -1.5, 1.5, 1.2); ctx.fill();
  ctx.fillStyle = '#1b1715'; ellipse(ctx, 14, -0.5, 1, 0.8); ctx.fill();
  ctx.fillStyle = '#c9b8a0'; line(ctx, [[16, -1], [20, -0.5], [16, 0]]); ctx.fill();
  for (const back of [1, 0]) {
    ctx.save(); ctx.scale(1, f * (back ? 0.8 : 1) || 0.05);
    ctx.fillStyle = back ? '#d9d6cf' : '#f5f3ee';
    ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(3, 0); ctx.quadraticCurveTo(4, -10, -4, -18); ctx.lineTo(-10, -16); ctx.quadraticCurveTo(-8, -6, -5, 0); ctx.fill();
    ctx.fillStyle = '#1b1715'; ctx.beginPath(); ctx.moveTo(-4, -18); ctx.lineTo(-10, -16); ctx.lineTo(-9, -12); ctx.lineTo(-3, -13); ctx.fill();
    ctx.restore();
  }
}

function monkey(ctx, t, eat) {
  // a snow monkey, sitting, red-faced, grooming or nibbling
  ctx.fillStyle = '#9a8a78'; ellipse(ctx, 0, -10, 9, 10); ctx.fill();
  ellipse(ctx, 6, -22 + (eat ? Math.sin(t * 6) : 0), 6, 6); ctx.fill();
  ctx.fillStyle = '#d8706a'; ellipse(ctx, 9, -21 + (eat ? Math.sin(t * 6) : 0), 3.5, 3.8); ctx.fill();
  ctx.fillStyle = '#1b1715'; ellipse(ctx, 10, -23, 0.7, 0.7); ctx.fill();
  ctx.strokeStyle = '#9a8a78'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  line(ctx, [[4, -12], [10, -15 + Math.sin(t * 5) * 3]]); ctx.stroke();
  ctx.fillStyle = '#c4b8a8'; ellipse(ctx, 0, -1, 8, 2); ctx.fill();
}

function penguin(ctx, t, eat) {
  const w = eat ? 0 : Math.sin(t * 9) * 0.15;
  ctx.save(); ctx.rotate(w);
  ctx.fillStyle = '#1d2128'; ellipse(ctx, 0, -14, 7, 14); ctx.fill();
  ctx.fillStyle = '#f5f6f8'; ellipse(ctx, 2, -12, 4.6, 11); ctx.fill();
  ctx.fillStyle = '#f2b232'; ellipse(ctx, 3, -24, 2.2, 1.4); ctx.fill();
  ctx.fillStyle = '#1d2128'; ellipse(ctx, 1, -27, 5, 4.5); ctx.fill();
  ctx.fillStyle = '#e8803a'; line(ctx, [[5, -27], [10, -26], [5, -25]]); ctx.fill();
  ctx.fillStyle = '#fff'; ellipse(ctx, 3, -28, 1.1, 1.1); ctx.fill();
  ctx.fillStyle = '#1d2128'; ellipse(ctx, -5, -14 , 2, 8, 0.3 + Math.sin(t * 9) * 0.2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#e8803a'; ellipse(ctx, -2, 0, 3, 1); ctx.fill(); ellipse(ctx, 3, 0, 3, 1); ctx.fill();
}

function yak(ctx, t, eat) {
  legs(ctx, [-13, -9, 11, 15], -18, 16, eat ? 0 : t * 0.7, '#2a221c', '#140f0b', 4.5);
  ctx.fillStyle = '#3a2e24';
  ellipse(ctx, 0, -28, 24, 13); ctx.fill();
  // long shaggy skirt of hair
  ctx.beginPath(); ctx.moveTo(-22, -24);
  for (let i = 0; i <= 10; i++) ctx.lineTo(-22 + i * 4.4, -14 + (i % 2) * 3 + Math.sin(t * 2 + i) * 0.6);
  ctx.lineTo(22, -24); ctx.fill();
  ellipse(ctx, 8, -38, 10, 7); ctx.fill();
  const hy = eat ? -12 : -30;
  ellipse(ctx, 26, hy, 8, 7); ctx.fill();
  ctx.strokeStyle = '#e7dcc0'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(24, hy - 5); ctx.quadraticCurveTo(18, hy - 14, 26, hy - 15); ctx.stroke();
  ctx.fillStyle = '#e9e4da'; ellipse(ctx, 31, hy + 2, 3, 2.5); ctx.fill();
  ctx.fillStyle = '#1b1715'; ellipse(ctx, 28, hy - 2, 0.9, 0.9); ctx.fill();
}

/** A snow leopard: pale, spotted, long thick tail. */
function leopard(ctx, t, eat) {
  legs(ctx, [-13, -9, 10, 14], -14, 14, eat ? 0 : t, '#d9d6cf', '#8a8680', 3.4);
  ctx.fillStyle = '#e6e2da';
  ellipse(ctx, 0, -20, 20, 8); ctx.fill();
  ctx.strokeStyle = '#e6e2da'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-18, -20); ctx.quadraticCurveTo(-34, -16 + Math.sin(t * 3) * 4, -36, -30); ctx.stroke();
  const hy = eat ? -12 : -24;
  ellipse(ctx, 22, hy, 7, 6); ctx.fill();
  ctx.beginPath(); ctx.moveTo(18, hy - 4); ctx.lineTo(19, hy - 9); ctx.lineTo(22, hy - 5); ctx.fill();
  ctx.fillStyle = '#5a5650';
  for (const [x, y] of [[-12, -22], [-6, -17], [0, -24], [6, -19], [11, -23], [-16, -18], [-28, -22], [-34, -27], [3, -15]]) { ellipse(ctx, x, y, 1.8, 1.4); ctx.fill(); }
  ctx.fillStyle = '#1b1715'; ellipse(ctx, 25, hy - 1.5, 1, 0.8); ctx.fill(); ellipse(ctx, 29, hy + 1, 1.2, 1); ctx.fill();
}

const KINDS = { cow, bear, moose, llama, camel, crane, monkey, penguin, yak, leopard };

/** An animal by name, at its natural size. `eat`: head down, grazing. */
export function drawCritter(ctx, kind, t, eat = false, pose) {
  const f = KINDS[kind];
  if (f) f(ctx, t, eat, pose);
}

/** Which of them fly, and how high above the ground they like to be. */
export const FLIERS = { crane: 1 };
