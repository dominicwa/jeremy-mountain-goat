// Jeremy's Mum, in five photos: an old lady goat in profile, smiling at the camera with big teeth
// and a little grey beard, in her best old-lady clothes. Holding flowers, drinking tadpoles,
// with a mighty eagle on her arm, on a cliff edge, and with an electric shaver. Each is drawn as
// a photo with a white border, in a frame 100 wide and 122 tall (y down), scaled to fit.

const TAU = Math.PI * 2;

// each photo: the scene behind her, her clothes, what's on her head, and what she's holding
const PHOTOS = [
  { title: 'Mum in Her Garden', sky: ['#9fd3f5', '#e6f5ff'], ground: '#79b85a', dress: '#b48ad6', cardi: '#f2d27a', top: 'hat', extra: 'pearls', hold: 'flowers', pose: { x: -4, lean: -0.05, kick: 0.9 } },
  { title: 'Mum Having a Drink', sky: ['#f6e7c8', '#fff7e6'], ground: '#c99c6b', dress: '#7cc5b0', cardi: '#e9e4d8', top: 'curlers', extra: 'apron', hold: 'tadpoles', pose: { x: 0, lean: -0.14 } },
  { title: 'Mum and the Mighty Eagle', sky: ['#7fb2e0', '#d6ebff'], ground: '#8d8f86', dress: '#d6a24a', cardi: '#7d4f8c', top: 'scarf', extra: 'brooch', hold: 'eagle', pose: { x: -9, lean: 0.06, s: 0.95 } },
  { title: 'Mum on the Edge', sky: ['#ffb98a', '#ffe9c9'], ground: '#9a8b78', dress: '#e07a8f', cardi: '#5a7fb5', top: 'bun', extra: 'shawl', hold: 'brolly', pose: { x: 8, y: -5, lean: 0.16, kick: 1.3 } },
  { title: 'Mum Having a Trim', sky: ['#cfe6ef', '#f4fbff'], ground: '#bfc9cc', dress: '#3f5f8f', cardi: '#f0b6c4', top: 'bonnet', extra: 'pearls', hold: 'shaver', pose: { x: 3, lean: 0.1 } },
];
export const MUM_PHOTOS = PHOTOS.length;

/** Mum herself, in her garden clothes, for the ending: in the photos' units (100 wide; her
 *  hooves at (50, 89), y down), facing right. hold: 'none', 'reach' (with reach 0 to 1) or
 *  'flowers'; pose: { lean, kick }. */
export function drawMumFigure(ctx, { hold = 'none', reach = 1, lean = 0, kick = 0 } = {}, t = 0) {
  mum(ctx, { ...PHOTOS[0], hold, reach, pose: { lean, kick } }, t);
}
export const mumTitle = (i) => PHOTOS[i % PHOTOS.length].title;

const FUR = '#f4f1ea', GREY = '#c9c4ba', INK = '#2a2622', HORN = '#7a6a58';

/** Photo i, centred on (cx, cy), w pixels wide, tilted by `tilt`. */
export function drawMumPhoto(ctx, cx, cy, w, i, tilt = 0, t = 0) {
  const P = PHOTOS[i % PHOTOS.length];
  const k = w / 100;
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(tilt); ctx.scale(k, k); ctx.translate(-50, -61);
  // the photo's white border and its shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(2, 3, 100, 122);
  ctx.fillStyle = '#fbfaf5'; ctx.fillRect(0, 0, 100, 122);
  ctx.save();
  ctx.beginPath(); ctx.rect(6, 6, 88, 88); ctx.clip();
  scene(ctx, P, t);
  mum(ctx, P, t);
  // a warm, old-photo wash
  ctx.fillStyle = 'rgba(255,220,160,0.12)'; ctx.fillRect(6, 6, 88, 88);
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = 0.4; ctx.strokeRect(6, 6, 88, 88);
  // the caption, handwritten-ish
  ctx.fillStyle = '#3b3a6b'; ctx.textAlign = 'center';
  ctx.font = 'italic 700 7px Georgia, "Times New Roman", serif';
  ctx.fillText(P.title, 50, 106);
  ctx.font = '600 4.5px system-ui, sans-serif'; ctx.fillStyle = '#7a7a8a';
  ctx.fillText(`${(i % PHOTOS.length) + 1} of ${PHOTOS.length}`, 50, 115);
  ctx.restore();
}

function scene(ctx, P, t) {
  const g = ctx.createLinearGradient(0, 6, 0, 94);
  g.addColorStop(0, P.sky[0]); g.addColorStop(1, P.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(6, 6, 88, 88);
  if (P.hold === 'flowers') {
    ctx.fillStyle = '#5f9e46'; ctx.fillRect(6, 78, 88, 16);
    for (let x = 8; x < 94; x += 7) { ctx.fillStyle = ['#ff6f91', '#ffd84d', '#ffffff', '#9f7aea'][(x / 7) % 4 | 0]; ctx.beginPath(); ctx.arc(x, 80 + ((x * 7) % 5), 1.6, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#c96f4a'; ctx.fillRect(10, 52, 18, 26); ctx.fillStyle = '#e9d7c0'; ctx.fillRect(12, 56, 6, 6); ctx.fillRect(20, 56, 6, 6);
    ctx.fillStyle = '#8a3b2a'; ctx.beginPath(); ctx.moveTo(8, 53); ctx.lineTo(19, 44); ctx.lineTo(30, 53); ctx.fill();
  } else if (P.hold === 'tadpoles') {
    // her kitchen: tiles, a shelf, a window
    ctx.fillStyle = '#efe2c4'; ctx.fillRect(6, 6, 88, 88);
    ctx.strokeStyle = 'rgba(160,130,90,0.35)'; ctx.lineWidth = 0.4;
    for (let y = 10; y < 80; y += 8) { ctx.beginPath(); ctx.moveTo(6, y); ctx.lineTo(94, y); ctx.stroke(); }
    for (let x = 10; x < 94; x += 8) { ctx.beginPath(); ctx.moveTo(x, 6); ctx.lineTo(x, 80); ctx.stroke(); }
    ctx.fillStyle = '#9fd3f5'; ctx.fillRect(12, 14, 20, 18); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.strokeRect(12, 14, 20, 18);
    ctx.beginPath(); ctx.moveTo(22, 14); ctx.lineTo(22, 32); ctx.stroke();
    ctx.fillStyle = '#a5794f'; ctx.fillRect(6, 80, 88, 14);
    ctx.fillStyle = '#8a5f3a'; ctx.fillRect(70, 22, 22, 2);
    for (const [x, c] of [[73, '#d9534f'], [79, '#5bc0de'], [85, '#f0ad4e']]) { ctx.fillStyle = c; ctx.fillRect(x, 15, 4, 7); }
  } else if (P.hold === 'eagle') {
    ctx.fillStyle = '#9aa7b5';
    ctx.beginPath(); ctx.moveTo(6, 70); ctx.lineTo(24, 40); ctx.lineTo(36, 55); ctx.lineTo(52, 30); ctx.lineTo(72, 58); ctx.lineTo(94, 42); ctx.lineTo(94, 94); ctx.lineTo(6, 94); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(47, 37); ctx.lineTo(52, 30); ctx.lineTo(57, 37); ctx.lineTo(52, 35); ctx.fill();
    ctx.fillStyle = P.ground; ctx.fillRect(6, 84, 88, 10);
  } else if (P.hold === 'brolly') {
    // a cliff edge, the drop, clouds far below
    ctx.fillStyle = '#fff2'; for (const [x, y, r] of [[20, 70, 9], [32, 74, 7], [78, 78, 10], [88, 70, 6]]) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#c1866b'; ctx.beginPath(); ctx.arc(76, 30, 9, 0, TAU); ctx.fill();
    ctx.fillStyle = P.ground; ctx.beginPath(); ctx.moveTo(6, 84); ctx.lineTo(66, 84); ctx.lineTo(70, 88); ctx.lineTo(64, 94); ctx.lineTo(6, 94); ctx.fill();
    ctx.fillStyle = '#7d6f5e'; ctx.beginPath(); ctx.moveTo(66, 84); ctx.lineTo(70, 88); ctx.lineTo(64, 94); ctx.lineTo(60, 94); ctx.fill();
    for (const [x, y] of [[71, 90], [74, 93]]) { ctx.fillStyle = '#7d6f5e'; ctx.fillRect(x, y, 1.6, 1.6); }
  } else if (P.hold === 'shaver') {
    ctx.fillStyle = '#e6f2f5'; ctx.fillRect(6, 6, 88, 88);
    ctx.strokeStyle = 'rgba(120,160,175,0.35)'; ctx.lineWidth = 0.4;
    for (let y = 10; y < 94; y += 6) { ctx.beginPath(); ctx.moveTo(6, y); ctx.lineTo(94, y); ctx.stroke(); }
    for (let x = 10; x < 94; x += 6) { ctx.beginPath(); ctx.moveTo(x, 6); ctx.lineTo(x, 94); ctx.stroke(); }
    // the bathroom mirror
    ctx.fillStyle = '#c8dde3'; ctx.beginPath(); ctx.ellipse(82, 30, 9, 13, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#ffffffaa'; ctx.beginPath(); ctx.ellipse(79, 25, 2, 5, 0.4, 0, TAU); ctx.fill();
  }
}

// Mum herself: standing on her hind legs, facing right, her head turned to the camera's side
function mum(ctx, P, t) {
  const stroke = () => { ctx.strokeStyle = INK; ctx.lineWidth = 0.7; ctx.stroke(); };
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // her pose in this photo: where she stands, leaning (about her hooves), a hoof kicked up behind
  const Q = P.pose || {};
  ctx.save();
  ctx.translate(50 + (Q.x || 0), 89 + (Q.y || 0)); ctx.rotate(Q.lean || 0); ctx.scale(Q.s || 1, Q.s || 1); ctx.translate(-50, -89);
  // legs and hooves, under the hem
  for (const x of [44, 54]) {
    ctx.save();
    if (x === 44 && Q.kick) { ctx.translate(x + 1.8, 79); ctx.rotate(Q.kick); ctx.translate(-x - 1.8, -79); }
    ctx.fillStyle = FUR; ctx.fillRect(x, 78, 3.6, 10); ctx.fillStyle = HORN; ctx.fillRect(x - 0.4, 87, 4.4, 2.4);
    ctx.restore();
  }
  // the shawl (behind) or the apron (in front, later)
  if (P.extra === 'shawl') { ctx.fillStyle = '#e8d4a8'; ctx.beginPath(); ctx.moveTo(38, 50); ctx.lineTo(62, 49); ctx.lineTo(58, 70); ctx.lineTo(40, 66); ctx.closePath(); ctx.fill(); stroke(); }
  // her dress, wide at the hem
  ctx.fillStyle = P.dress;
  ctx.beginPath(); ctx.moveTo(41, 50); ctx.quadraticCurveTo(50, 46, 60, 50); ctx.lineTo(66, 80); ctx.quadraticCurveTo(50, 84, 34, 80); ctx.closePath(); ctx.fill(); stroke();
  // little flowers on the dress
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (const [x, y] of [[42, 62], [52, 58], [58, 70], [46, 74], [38, 76], [61, 62]]) { ctx.beginPath(); ctx.arc(x, y, 1, 0, TAU); ctx.fill(); }
  if (P.extra === 'apron') { ctx.fillStyle = '#fff6ec'; ctx.beginPath(); ctx.moveTo(48, 58); ctx.lineTo(62, 58); ctx.lineTo(64, 78); ctx.lineTo(50, 79); ctx.closePath(); ctx.fill(); stroke(); }
  // the cardigan: over her shoulders, buttoned down the front
  ctx.fillStyle = P.cardi;
  ctx.beginPath(); ctx.moveTo(40, 50); ctx.quadraticCurveTo(50, 45, 61, 50); ctx.lineTo(62, 64); ctx.lineTo(57, 64); ctx.lineTo(55, 54); ctx.lineTo(45, 54); ctx.lineTo(43, 66); ctx.lineTo(38, 64); ctx.closePath(); ctx.fill(); stroke();
  ctx.fillStyle = INK; for (const y of [56, 59, 62]) { ctx.beginPath(); ctx.arc(56.2, y, 0.55, 0, TAU); ctx.fill(); }
  // the neck
  ctx.fillStyle = FUR; ctx.beginPath(); ctx.moveTo(48, 50); ctx.lineTo(50, 38); ctx.lineTo(58, 38); ctx.lineTo(57, 50); ctx.closePath(); ctx.fill();
  if (P.extra === 'pearls') { ctx.fillStyle = '#fffdf5'; for (let a = 0.15; a < 1; a += 0.12) { ctx.beginPath(); ctx.arc(48 + a * 9, 48 + Math.sin(a * Math.PI) * 3, 0.9, 0, TAU); ctx.fill(); ctx.strokeStyle = '#bbb'; ctx.lineWidth = 0.2; ctx.stroke(); } }
  if (P.extra === 'brooch') { ctx.fillStyle = '#d4af37'; ctx.beginPath(); ctx.arc(46, 53, 1.6, 0, TAU); ctx.fill(); ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(46, 53, 0.8, 0, TAU); ctx.fill(); }

  // the arm (her near front leg, in its sleeve) and what she's holding
  holding(ctx, P, t, stroke);

  // the head, in profile, nose to the right
  const hx = 55, hy = 30;
  // the ear, drooping back
  ctx.fillStyle = FUR; ctx.beginPath(); ctx.ellipse(hx - 8, hy + 1, 5, 2, 0.5, 0, TAU); ctx.fill(); stroke();
  ctx.fillStyle = '#e8b4a8'; ctx.beginPath(); ctx.ellipse(hx - 8, hy + 1, 3.4, 1, 0.5, 0, TAU); ctx.fill();
  // little curled horns
  ctx.fillStyle = HORN; ctx.beginPath(); ctx.moveTo(hx - 3, hy - 6); ctx.quadraticCurveTo(hx - 9, hy - 13, hx - 13, hy - 9); ctx.quadraticCurveTo(hx - 9, hy - 10, hx - 5, hy - 4); ctx.fill();
  // skull and long muzzle
  ctx.fillStyle = FUR;
  ctx.beginPath(); ctx.ellipse(hx, hy, 8.5, 7.8, 0, 0, TAU); ctx.fill(); stroke();
  ctx.beginPath(); ctx.ellipse(hx + 8, hy + 4, 8.5, 5.2, 0.18, 0, TAU); ctx.fill(); stroke();
  ctx.fillStyle = FUR; ctx.beginPath(); ctx.ellipse(hx + 3, hy + 2, 6, 5, 0, 0, TAU); ctx.fill();
  // the nose
  ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(hx + 15.4, hy + 4.4, 1.5, 1.1, 0.3, 0, TAU); ctx.fill();
  // the grin: a wide smile and big teeth
  ctx.fillStyle = '#7a2a2a';
  ctx.beginPath(); ctx.moveTo(hx + 6, hy + 6.8); ctx.quadraticCurveTo(hx + 11, hy + 10.5, hx + 15.5, hy + 7.4); ctx.lineTo(hx + 15, hy + 6.6); ctx.quadraticCurveTo(hx + 11, hy + 8, hx + 6.4, hy + 6.2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fffbea'; ctx.strokeStyle = '#bdb39c'; ctx.lineWidth = 0.25;
  for (let i = 0; i < 4; i++) { const x = hx + 8.2 + i * 1.7; ctx.fillRect(x, hy + 6.9, 1.5, 2.3 - Math.abs(i - 1.5) * 0.3); ctx.strokeRect(x, hy + 6.9, 1.5, 2.3 - Math.abs(i - 1.5) * 0.3); }
  // rosy cheek
  ctx.fillStyle = 'rgba(240,130,140,0.4)'; ctx.beginPath(); ctx.arc(hx + 4, hy + 5, 2.2, 0, TAU); ctx.fill();
  // the little grey beard
  ctx.fillStyle = GREY;
  ctx.beginPath(); ctx.moveTo(hx + 4, hy + 8.5); ctx.quadraticCurveTo(hx + 4.5, hy + 14, hx + 2.4, hy + 16.5); ctx.quadraticCurveTo(hx + 1.6, hy + 13.5, hx + 0.6, hy + 14.5); ctx.quadraticCurveTo(hx, hy + 11, hx + 0.8, hy + 8); ctx.closePath(); ctx.fill(); stroke();
  // the eye, looking at the camera, with lashes; her glasses
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(hx + 3, hy - 1, 2.2, 2, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(hx + 2.6, hy - 0.6, 1.2, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx + 2.2, hy - 1.1, 0.4, 0, TAU); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 0.5;
  for (const a of [-1.9, -1.5, -1.1]) { ctx.beginPath(); ctx.moveTo(hx + 3 + Math.cos(a) * 2.2, hy - 1 + Math.sin(a) * 2); ctx.lineTo(hx + 3 + Math.cos(a) * 3.4, hy - 1 + Math.sin(a) * 3.2); ctx.stroke(); }
  ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 0.6;
  ctx.beginPath(); ctx.arc(hx + 3.2, hy - 0.8, 3.4, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hx - 0.2, hy - 1.2); ctx.lineTo(hx - 6, hy - 0.4); ctx.stroke();
  // and on her head
  hat(ctx, P, hx, hy, stroke);
  ctx.restore();
}

function hat(ctx, P, hx, hy, stroke) {
  if (P.top === 'hat') {
    // a straw hat with a flower
    ctx.fillStyle = '#e8c872'; ctx.beginPath(); ctx.ellipse(hx - 1, hy - 6.5, 13, 2.6, -0.08, 0, TAU); ctx.fill(); stroke();
    ctx.beginPath(); ctx.ellipse(hx - 1.5, hy - 9, 7, 4.5, -0.08, Math.PI, TAU); ctx.fill(); stroke();
    ctx.fillStyle = '#e05a7a'; ctx.fillRect(hx - 8.5, hy - 9, 14, 1.6);
    ctx.fillStyle = '#ff8fab'; for (let a = 0; a < TAU; a += TAU / 5) { ctx.beginPath(); ctx.arc(hx + 4 + Math.cos(a) * 1.5, hy - 9.5 + Math.sin(a) * 1.5, 1.2, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#ffd84d'; ctx.beginPath(); ctx.arc(hx + 4, hy - 9.5, 0.9, 0, TAU); ctx.fill();
  } else if (P.top === 'curlers') {
    ctx.fillStyle = GREY; ctx.beginPath(); ctx.ellipse(hx - 2, hy - 7, 7, 3.4, 0, Math.PI, TAU); ctx.fill();
    for (const [x, c] of [[-7, '#f7a1c4'], [-3, '#9fd8ff'], [1, '#ffe27a'], [5, '#f7a1c4']]) { ctx.fillStyle = c; ctx.fillRect(hx + x - 1.4, hy - 10.5, 2.8, 3.6); ctx.strokeStyle = INK; ctx.lineWidth = 0.3; ctx.strokeRect(hx + x - 1.4, hy - 10.5, 2.8, 3.6); }
  } else if (P.top === 'scarf') {
    // a headscarf, knotted under the chin
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.moveTo(hx - 9, hy + 3); ctx.quadraticCurveTo(hx - 10, hy - 10, hx + 1, hy - 9); ctx.quadraticCurveTo(hx + 8, hy - 8, hx + 6, hy - 2); ctx.lineTo(hx + 1, hy - 3); ctx.quadraticCurveTo(hx - 4, hy - 4, hx - 5, hy + 4); ctx.closePath(); ctx.fill(); stroke();
    ctx.fillStyle = '#fff'; for (const [x, y] of [[-6, -4], [-2, -7], [2, -6], [-7, 0]]) { ctx.beginPath(); ctx.arc(hx + x, hy + y, 0.7, 0, TAU); ctx.fill(); }
  } else if (P.top === 'bun') {
    // grey hair up in a bun, a pencil through it
    ctx.fillStyle = GREY; ctx.beginPath(); ctx.ellipse(hx - 1, hy - 6.5, 7.5, 3.6, 0, Math.PI, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(hx - 4, hy - 10.5, 3.4, 0, TAU); ctx.fill(); stroke();
    ctx.strokeStyle = '#e0b030'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(hx - 9, hy - 13); ctx.lineTo(hx + 1, hy - 8.5); ctx.stroke();
  } else if (P.top === 'bonnet') {
    ctx.fillStyle = '#fff4f8'; ctx.beginPath(); ctx.ellipse(hx - 2, hy - 3, 9.5, 9, 0, Math.PI * 0.85, Math.PI * 2.05); ctx.fill(); stroke();
    ctx.strokeStyle = '#f0b6c4'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(hx - 6, hy + 3); ctx.quadraticCurveTo(hx - 2, hy + 9, hx + 2, hy + 10); ctx.stroke();
    ctx.fillStyle = '#f0b6c4'; for (let x = -9; x < 7; x += 3) { ctx.beginPath(); ctx.arc(hx + x, hy - 10.5 + Math.abs(x) * 0.15, 1, 0, TAU); ctx.fill(); }
  }
}

function holding(ctx, P, t, stroke) {
  const sleeve = (x0, y0, x1, y1) => {
    ctx.strokeStyle = INK; ctx.lineWidth = 5.2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = P.cardi; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.fillStyle = HORN; ctx.beginPath(); ctx.arc(x1, y1, 1.8, 0, TAU); ctx.fill();
  };
  if (P.hold === 'reach' || P.hold === 'none') {
    // a hoof held out (reach: 0 down by her side, 1 straight out), or down by her side
    const k = P.hold === 'none' ? 0 : P.reach ?? 1, a = -1.35 + k * 1.25;
    sleeve(54, 53, 54 + Math.cos(a) * 14, 53 - Math.sin(a) * 14);
  } else if (P.hold === 'flowers') {
    sleeve(54, 53, 64, 58);
    ctx.strokeStyle = '#3e8e41'; ctx.lineWidth = 0.8;
    for (const a of [-0.5, -0.2, 0.1, 0.4]) { ctx.beginPath(); ctx.moveTo(64, 60); ctx.lineTo(66 + Math.sin(a) * 9, 49 - Math.cos(a) * 3); ctx.stroke(); }
    for (const [x, y, c] of [[62, 47, '#ff6f91'], [66, 45, '#ffd84d'], [70, 47, '#9f7aea'], [67, 50, '#ff9f43'], [72, 51, '#ff6f91']]) {
      ctx.fillStyle = c; for (let a = 0; a < TAU; a += TAU / 5) { ctx.beginPath(); ctx.arc(x + Math.cos(a) * 1.3, y + Math.sin(a) * 1.3, 1.1, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(x, y, 0.7, 0, TAU); ctx.fill();
    }
  } else if (P.hold === 'tadpoles') {
    // the jar up to her mouth, tadpoles wriggling in it
    sleeve(54, 53, 66, 44);
    ctx.save(); ctx.translate(70, 40); ctx.rotate(-0.5);
    ctx.fillStyle = 'rgba(170,220,190,0.75)'; ctx.fillRect(-4, -6, 8, 11); ctx.strokeStyle = INK; ctx.lineWidth = 0.5; ctx.strokeRect(-4, -6, 8, 11);
    ctx.fillStyle = '#c9a66b'; ctx.fillRect(-4.4, -7.4, 8.8, 1.6);
    ctx.fillStyle = '#2b2b2b';
    for (let i = 0; i < 4; i++) { const x = -2 + (i % 2) * 3.4, y = -3 + i * 1.8 + Math.sin(t * 6 + i) * 0.5; ctx.beginPath(); ctx.ellipse(x, y, 0.9, 0.7, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - 0.6, y); ctx.quadraticCurveTo(x - 2, y + Math.sin(t * 10 + i), x - 2.6, y); ctx.lineWidth = 0.4; ctx.strokeStyle = '#2b2b2b'; ctx.stroke(); }
    ctx.restore();
  } else if (P.hold === 'eagle') {
    // a mighty eagle perched on her arm, wings half open
    sleeve(53, 54, 70, 56);
    ctx.save(); ctx.translate(74, 46);
    ctx.fillStyle = '#5b3a1e';
    ctx.beginPath(); ctx.moveTo(-4, 0); ctx.quadraticCurveTo(-14, -12, -20, -6); ctx.quadraticCurveTo(-12, -4, -6, 4); ctx.fill();
    ctx.beginPath(); ctx.moveTo(4, 0); ctx.quadraticCurveTo(14, -14, 20, -8); ctx.quadraticCurveTo(12, -4, 6, 4); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 3, 5, 7, 0, 0, TAU); ctx.fill(); stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(1, -5, 3.6, 0, TAU); ctx.fill(); stroke();
    ctx.fillStyle = '#f2b21a'; ctx.beginPath(); ctx.moveTo(4, -6); ctx.quadraticCurveTo(8, -5, 6.4, -2.6); ctx.lineTo(4, -4); ctx.fill();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(2.4, -6, 0.6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f2b21a'; ctx.fillRect(-2, 9.5, 1.2, 1.6); ctx.fillRect(1, 9.5, 1.2, 1.6);
    ctx.restore();
  } else if (P.hold === 'brolly') {
    // an umbrella up, on the very edge
    sleeve(54, 53, 63, 50);
    ctx.strokeStyle = INK; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(63, 52); ctx.lineTo(63, 18); ctx.stroke();
    ctx.fillStyle = '#2d6a4f'; ctx.beginPath(); ctx.moveTo(47, 24); ctx.quadraticCurveTo(63, 8, 79, 24); ctx.quadraticCurveTo(75, 21, 71, 24); ctx.quadraticCurveTo(67, 21, 63, 24); ctx.quadraticCurveTo(59, 21, 55, 24); ctx.quadraticCurveTo(51, 21, 47, 24); ctx.fill(); stroke();
    ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(61.6, 52, 1.4, 0, Math.PI); ctx.stroke();
  } else if (P.hold === 'shaver') {
    sleeve(54, 53, 64, 47);
    ctx.save(); ctx.translate(66, 44); ctx.rotate(-0.6);
    ctx.fillStyle = '#2f3640'; ctx.fillRect(-2.2, -7, 4.4, 10); ctx.strokeStyle = INK; ctx.lineWidth = 0.4; ctx.strokeRect(-2.2, -7, 4.4, 10);
    ctx.fillStyle = '#c8d6e5'; ctx.fillRect(-2.6, -8.6, 5.2, 1.8);
    ctx.fillStyle = '#7bed9f'; ctx.beginPath(); ctx.arc(0, -2, 0.7, 0, TAU); ctx.fill();
    ctx.restore();
    // bzzz lines
    ctx.strokeStyle = 'rgba(40,40,60,0.6)'; ctx.lineWidth = 0.4;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(70 + i * 1.6, 34 - i); ctx.lineTo(72 + i * 1.6, 32 - i + Math.sin(t * 30 + i)); ctx.stroke(); }
  }
}
