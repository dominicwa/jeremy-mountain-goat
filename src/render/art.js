// Jeremy's colours, and the scalloped circles his wool is drawn with.
const TAU = Math.PI * 2;
export const FUR = '#f7f4ec';
export const FUR_SHADE = '#cdc4b2';
export const OUTLINE = '#4a4339';
export const LEG_COLOUR = '#b9b0a0';
export const HORN = '#25211d';

/** Circles with a scalloped edge, added to the current path. */
export function fluff(ctx, x, y, r, bumps = 9, amp = 0.16, seed = 0) {
  const n = bumps;
  for (let i = 0; i <= n; i++) {
    const a0 = (i / n) * TAU + seed, a1 = ((i + 1) / n) * TAU + seed;
    const am = (a0 + a1) / 2;
    const ro = r * (1 + amp);
    if (i === 0) ctx.moveTo(x + Math.cos(a0) * r, y + Math.sin(a0) * r);
    ctx.quadraticCurveTo(x + Math.cos(am) * ro * 1.05, y + Math.sin(am) * ro * 1.05, x + Math.cos(a1) * r, y + Math.sin(a1) * r);
  }
  ctx.closePath();
}

/** Jeremy's head, face on, for the map and the lives on the HUD: white wool, a long face,
 *  black horns curling back, a beard. (x, y) is its middle; s about half its width. */
export function drawHead(ctx, x, y, s, { tilt = 0, blink = false, grey = false } = {}) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(tilt);
  if (grey) ctx.globalAlpha *= 0.35;
  // horns: two clear crescents sweeping up and out, standing just off the top of his head
  ctx.fillStyle = HORN;
  for (const k of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(k * s * 0.12, -s * 1.02);
    ctx.quadraticCurveTo(k * s * 0.2, -s * 1.75, k * s * 0.95, -s * 1.85);
    ctx.quadraticCurveTo(k * s * 0.55, -s * 1.5, k * s * 0.48, -s * 0.98);
    ctx.closePath(); ctx.fill();
  }
  // ears, out to the sides
  ctx.fillStyle = FUR; ctx.strokeStyle = OUTLINE; ctx.lineWidth = s * 0.08;
  for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(k * s * 0.82, -s * 0.38, s * 0.36, s * 0.15, k * 0.35, 0, TAU); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = FUR; ctx.strokeStyle = OUTLINE; ctx.lineWidth = s * 0.1;
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.7, s * 0.95, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); for (let k = 0; k < 5; k++) fluff(ctx, (k - 2) * s * 0.28, -s * 0.85, s * 0.24, 7, 0.2, k); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-s * 0.25, s * 0.8); ctx.lineTo(0, s * 1.5); ctx.lineTo(s * 0.25, s * 0.8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2a2420';
  for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(k * s * 0.3, -s * 0.15, s * 0.11, s * 0.13 * (blink ? 0.2 : 1), 0, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#d99a8c'; ctx.beginPath(); ctx.ellipse(0, s * 0.55, s * 0.22, s * 0.12, 0, 0, TAU); ctx.fill();
  ctx.restore();
}
