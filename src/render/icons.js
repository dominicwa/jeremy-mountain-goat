// The power-ups' icons, drawn: for the HUD (drawIcon, on the game's canvas) and the choice cards
// (iconURL, a picture made once). Each is drawn in a box 100 across, centred, y down.
import { heart } from './scene.js';
import { drawMumPhoto } from './mum.js';

const TAU = Math.PI * 2;
const INK = '#2a2622';
const RAINBOW = ['#ff4d4d', '#ff9f1c', '#ffe14d', '#5fdd6b', '#4db8ff', '#9b6bff'];

const ICONS = {
  life(ctx) {
    heart(ctx, 50, 60, 96, '#ff4f7b');
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(36, 40, 7, 4, -0.6, 0, TAU); ctx.fill();
  },
  chute(ctx) {
    // a striped canopy, its lines, and a little goat hanging
    const cols = ['#ff5a5f', '#fff4e0', '#ff5a5f', '#fff4e0', '#ff5a5f'];
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = cols[i]; ctx.beginPath(); ctx.moveTo(50, 46);
      ctx.arc(50, 46, 40, Math.PI + i * Math.PI / 5, Math.PI + (i + 1) * Math.PI / 5); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(50, 46, 40, Math.PI, TAU); ctx.lineTo(10, 46); ctx.stroke();
    ctx.lineWidth = 1.6; for (const x of [12, 30, 50, 70, 88]) { ctx.beginPath(); ctx.moveTo(x, 46); ctx.lineTo(50, 80); ctx.stroke(); }
    ctx.fillStyle = '#f4f1ea'; ctx.beginPath(); ctx.ellipse(50, 84, 10, 7, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(56, 81, 3, 0, TAU); ctx.fill();
  },
  poop(ctx) {
    // a pill, and the poop it makes
    ctx.save(); ctx.translate(30, 30); ctx.rotate(-0.6);
    ctx.fillStyle = '#ff6fa8'; ctx.beginPath(); ctx.roundRect(-18, -9, 18, 18, [9, 0, 0, 9]); ctx.fill();
    ctx.fillStyle = '#fff4e0'; ctx.beginPath(); ctx.roundRect(0, -9, 18, 18, [0, 9, 9, 0]); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.roundRect(-18, -9, 36, 18, 9); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#8a5a2b'; ctx.strokeStyle = '#4a2e14'; ctx.lineWidth = 2.4;
    for (const [y, w] of [[86, 30], [72, 23], [60, 15]]) { ctx.beginPath(); ctx.ellipse(60, y, w, 9, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(60, 52); ctx.quadraticCurveTo(66, 44, 72, 46); ctx.quadraticCurveTo(66, 50, 64, 54); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; for (const x of [53, 67]) { ctx.beginPath(); ctx.arc(x, 72, 4, 0, TAU); ctx.fill(); }
    ctx.fillStyle = INK; for (const x of [54, 68]) { ctx.beginPath(); ctx.arc(x, 73, 2, 0, TAU); ctx.fill(); }
  },
  rocket(ctx) {
    // a rainbow behind, the rocket climbing
    ctx.lineCap = 'round';
    RAINBOW.forEach((c, i) => { ctx.strokeStyle = c; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(6, 96 - i * 4); ctx.quadraticCurveTo(26, 70 - i * 4, 40, 64 - i * 4); ctx.stroke(); });
    ctx.save(); ctx.translate(60, 44); ctx.rotate(-0.8);
    ctx.fillStyle = '#f4f4f8'; ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-26, -9); ctx.lineTo(16, -9); ctx.quadraticCurveTo(34, 0, 16, 9); ctx.lineTo(-26, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
    RAINBOW.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(-21 + i * 6, -8, 3.5, 16); });
    ctx.fillStyle = '#e8414b'; ctx.beginPath(); ctx.moveTo(16, -9); ctx.quadraticCurveTo(34, 0, 16, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-26, 9 * sd); ctx.lineTo(-34, 20 * sd); ctx.lineTo(-16, 9 * sd); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#9fd8ff'; ctx.beginPath(); ctx.arc(4, 0, 4.5, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
  },
  ladder(ctx) {
    ctx.save(); ctx.translate(50, 50); ctx.rotate(-0.5);
    ctx.strokeStyle = '#6b4320'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    for (const x of [-14, 14]) { ctx.beginPath(); ctx.moveTo(x, -42); ctx.lineTo(x, 42); ctx.stroke(); }
    ctx.strokeStyle = '#c98b4a'; ctx.lineWidth = 5;
    for (const x of [-14, 14]) { ctx.beginPath(); ctx.moveTo(x, -42); ctx.lineTo(x, 42); ctx.stroke(); }
    ctx.lineWidth = 6; for (let y = -30; y <= 30; y += 15) { ctx.strokeStyle = '#6b4320'; ctx.beginPath(); ctx.moveTo(-14, y); ctx.lineTo(14, y); ctx.stroke(); ctx.strokeStyle = '#e0a86a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-12, y); ctx.lineTo(12, y); ctx.stroke(); ctx.lineWidth = 6; }
    ctx.restore();
  },
  tadpoles(ctx, t) {
    // a jar of green water, tadpoles in it, a lid
    ctx.fillStyle = 'rgba(150,215,170,0.9)'; ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.roundRect(22, 24, 56, 68, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c9a66b'; ctx.beginPath(); ctx.roundRect(18, 12, 64, 14, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(28, 32, 6, 48);
    ctx.fillStyle = '#2b2b2b'; ctx.strokeStyle = '#2b2b2b'; ctx.lineWidth = 2;
    for (const [x, y, k] of [[44, 44, 0], [62, 58, 1], [42, 72, 2], [60, 80, 3]]) {
      const w = Math.sin(t * 6 + k) * 3;
      ctx.beginPath(); ctx.ellipse(x, y, 5, 4, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.quadraticCurveTo(x - 10, y + w, x - 14, y); ctx.stroke();
    }
  },
  shaver(ctx) {
    ctx.save(); ctx.translate(50, 54); ctx.rotate(-0.4);
    ctx.fillStyle = '#2f3640'; ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.roundRect(-14, -26, 28, 62, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c8d6e5'; ctx.beginPath(); ctx.roundRect(-17, -36, 34, 12, 4); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#6b7a8a'; ctx.lineWidth = 1.5; for (let x = -13; x <= 13; x += 4) { ctx.beginPath(); ctx.moveTo(x, -35); ctx.lineTo(x, -25); ctx.stroke(); }
    ctx.fillStyle = '#7bed9f'; ctx.beginPath(); ctx.arc(0, -4, 5, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(40,40,60,0.7)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(70 + i * 7, 20 - i * 2); ctx.lineTo(76 + i * 7, 12 - i * 2); ctx.stroke(); }
  },
  mum(ctx, t) { drawMumPhoto(ctx, 50, 50, 70, 0, -0.1, t); },
  bajo(ctx) {
    // a twelve-string bajo sexto: a deep body, a long neck
    ctx.save(); ctx.translate(46, 56); ctx.rotate(-0.7);
    ctx.fillStyle = '#6b3a1e'; ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
    ctx.fillRect(-4, -54, 8, 40); ctx.strokeRect(-4, -54, 8, 40);
    ctx.fillStyle = '#3a2010'; ctx.fillRect(-6, -62, 12, 10); ctx.strokeRect(-6, -62, 12, 10);
    ctx.fillStyle = '#c0712f'; ctx.beginPath(); ctx.ellipse(0, 6, 22, 24, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3a2010'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#f2e6c8'; ctx.lineWidth = 0.8; for (const x of [-2.5, -1, 0.5, 2]) { ctx.beginPath(); ctx.moveTo(x, -58); ctx.lineTo(x, 22); ctx.stroke(); }
    ctx.fillStyle = '#3a2010'; ctx.fillRect(-8, 20, 16, 4);
    ctx.restore();
  },
};

/** Power-up `id`'s icon, centred on (x, y), `size` across. */
export function drawIcon(ctx, id, x, y, size, t = 0) {
  const f = ICONS[id];
  if (!f) return;
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2); ctx.scale(size / 100, size / 100);
  ctx.lineJoin = 'round';
  f(ctx, t);
  ctx.restore();
}

const urls = {};
/** Power-up `id`'s icon as a picture (a data URL), for the menus. */
export function iconURL(id) {
  if (urls[id]) return urls[id];
  if (typeof document === 'undefined') return '';
  const cv = document.createElement('canvas'); cv.width = cv.height = 160;
  drawIcon(cv.getContext('2d'), id, 80, 80, 150, 0.4);
  return (urls[id] = cv.toDataURL('image/png'));
}

/** A music note drawn (fonts may not have ♪): one quaver, or two beamed. s: its height in pixels. */
export function drawNote(ctx, x, y, s, two, fill, edge = 'rgba(30,30,40,0.6)') {
  const k = s / 16;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.beginPath();
  const head = (hx) => { ctx.moveTo(hx + 3.2, 4); ctx.ellipse(hx, 4, 3.2, 2.3, -0.4, 0, Math.PI * 2); };
  if (two) {
    head(-5); head(5);
    ctx.rect(-2.6, -10, 1.6, 14); ctx.rect(7.4, -12, 1.6, 15);
    ctx.moveTo(-2.6, -10); ctx.lineTo(9, -12.5); ctx.lineTo(9, -9); ctx.lineTo(-2.6, -6.5); ctx.closePath();
  } else {
    head(0);
    ctx.rect(2.4, -11, 1.6, 15);
    ctx.moveTo(2.4, -11); ctx.quadraticCurveTo(9, -8, 7.5, -1.5); ctx.quadraticCurveTo(7, -6, 4, -6.5); ctx.closePath();
  }
  ctx.lineWidth = 2 / k; ctx.strokeStyle = edge; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.fillStyle = fill; ctx.fill('nonzero');
  ctx.restore();
}
