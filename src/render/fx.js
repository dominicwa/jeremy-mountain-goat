// Effects: dust, snow, gravel, spray and blood; blood stains and pools left on the rock;
// bits of Jeremy (eyes, horns, heart, lungs, liver, ribs) bouncing down the mountain; and
// floating words. None of this changes the game: it's all for show (so it may use Math.random).
import { HORN } from './art.js';
import { hornPath } from './body.js';

import { drawNote } from './icons.js';
const TAU = Math.PI * 2;
const rand = (a, b) => a + (b - a) * Math.random();

// organs: [half length, half width, colour, darker colour, bounce]
const ORGANS = {
  heart: [4, 3.5, '#a3121a', '#5e070c', 0.3],
  lung: [6, 3.6, '#e58b94', '#a8505a', 0.4],
  liver: [6.5, 3, '#6e1414', '#3d0808', 0.2],
  kidney: [3, 2, '#7b2222', '#481010', 0.3],
  ribs: [8, 6, '#efe6cf', '#b8ab8c', 0.5],
  horn: [5, 2, HORN, '#000', 0.55],
  eye: [2.6, 2.6, '#fff', '#6b0a0e', 0.6],
};

export function createFx(T, opts = {}) {
  const parts = [];
  const stains = [];
  const words = [];
  const gore = () => Math.max(0, opts.gore ? opts.gore() : 1);

  function add(p) { if (parts.length < 2500) parts.push(p); }

  function puff(x, y, n, color, speed = 60, size = 5, up = 0.6) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI) * (Math.random() < 0.5 ? 1 : -1) * 0.5 + Math.PI / 2;
      add({ kind: 'puff', x: x + rand(-6, 6), y: y + rand(0, 4), vx: Math.cos(a) * speed * rand(0.3, 1) * (Math.random() < 0.5 ? -1 : 1), vy: Math.abs(Math.sin(a)) * speed * up * rand(0.3, 1), life: rand(0.4, 0.9), t: 0, size: size * rand(0.6, 1.4), color });
    }
  }
  function bits(x, y, n, color, speed, size = 2, kind = 'bit') {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU);
      add({ kind, x, y, vx: Math.cos(a) * speed * rand(0.2, 1), vy: Math.abs(Math.sin(a)) * speed * rand(0.3, 1.2), life: rand(0.6, 1.6), t: 0, size: size * rand(0.5, 1.3), color });
    }
  }
  function blood(x, y, n, speed, vx = 0, vy = 0) {
    if (gore() <= 0) return;
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU);
      add({ kind: 'blood', x, y, vx: vx + Math.cos(a) * speed * rand(0.1, 1), vy: vy + Math.sin(a) * speed * rand(0.1, 1) + speed * 0.3, life: rand(1, 2.5), t: 0, size: rand(1, 3.2), color: Math.random() < 0.5 ? '#9e0c12' : '#c4121a' });
    }
  }
  function stain(x, y, r, nx = 0, ny = 1, c = null) {
    if (gore() <= 0 && !c) return;
    if (stains.length > 900) stains.splice(0, 50);
    // a splat: overlapping blobs spread along the rock, flecks round it
    const drops = [[0, 0, r * 0.62]];
    for (let i = 0; i < 4 + r / 2; i++) { const t = rand(-1, 1); drops.push([t * r * 1.3, rand(-0.25, 0.3) * r, rand(0.18, 0.55) * r * (1 - Math.abs(t) * 0.5)]); }
    for (let i = 0; i < 3 + r / 3; i++) drops.push([rand(-2.4, 2.4) * r, rand(-0.6, 0.9) * r, rand(0.06, 0.16) * r]);
    // and runs of it trickling down, more on a steep face than on flat ground
    const runs = [];
    const steep = 1 - Math.abs(ny);
    if (!c) {
      const n = Math.round(rand(0, 1.4) + steep * 3 + (r > 8 ? 1 : 0));
      for (let i = 0; i < n; i++) runs.push({ t: rand(-0.9, 0.9) * r, len: 0, max: rand(1.5, 6) * r * (0.25 + steep), w: rand(0.18, 0.32) * Math.sqrt(r) + 0.6, v: rand(3, 9) * (0.4 + steep) });
    }
    stains.push({ x, y, r, a: Math.atan2(-nx, ny), nx, ny, drops, runs, c: c || (Math.random() < 0.5 ? '#7d0a0f' : '#930d14'), grow: 1 });
  }
  /** A pool of blood that spreads out to r. */
  function pool(x, y, r) {
    if (gore() <= 0) return;
    for (const s of stains) if (s.pool && Math.hypot(s.x - x, s.y - y) < s.r) { s.max = Math.max(s.max, r); return; }
    stain(x, y, Math.max(2, r * 0.2));
    const s = stains[stains.length - 1];
    s.pool = true; s.max = r; s.grow = 0.1; s.drops = s.drops.slice(0, 3);
  }
  /** A bit of him flying off: an organ, an eye or a horn. */
  function organ(kind, x, y, vx, vy) {
    if (gore() <= 0 && kind !== 'horn') return;
    add({ kind: 'organ', organ: kind, x, y, vx, vy, life: 30, t: 0, size: 1, spin: rand(-14, 14), a: rand(0, TAU), rest: 0 });
  }
  function say(text, x, y, color = '#fff', size = 1) {
    words.push({ text, x, y, t: 0, life: 1.8, color, size });
    if (words.length > 8) words.shift();
  }

  // --- each frame ----------------------------------------------------------------------
  function step(dt, G) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.t += dt;
      if (p.t > p.life) { parts.splice(i, 1); continue; }
      if (p.kind === 'puff') { p.vx *= Math.exp(-dt * 3); p.vy = p.vy * Math.exp(-dt * 3) + 8 * dt; }
      else if (p.kind === 'note') { p.vx *= Math.exp(-dt * 1.5); p.vy = 30 + Math.sin(p.t * 4) * 10; }
      else { p.vy -= G * dt * (p.kind === 'spray' ? 0.8 : 1); }
      const ox = p.x, oy = p.y;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 'organ') {
        p.a += p.spin * dt;
        if (p.organ !== 'horn' && p.organ !== 'ribs' && Math.random() < dt * 8 && Math.hypot(p.vx, p.vy) > 30) blood(p.x, p.y, 1, 30);
      }
      if (p.kind !== 'puff' && p.kind !== 'spark' && p.kind !== 'note' && T.sample(p.x, p.y) >= 0) {
        if (p.kind === 'poop') { if (Math.random() < 0.6) stain(ox, oy, rand(2, 5), 0, 1, Math.random() < 0.5 ? '#5a3a1c' : '#6e4824'); parts.splice(i, 1); continue; }
        if (p.kind === 'milk') { if (Math.random() < 0.3) stain(ox, oy, rand(1, 2.5), 0, 1, '#f4f6f8'); parts.splice(i, 1); continue; }
        if (p.kind === 'blood') { if (Math.random() < 0.5) { const [nx, ny] = T.normalAt(p.x, p.y); stain(ox, oy, rand(0.8, 2.2) * (0.6 + p.size * 0.25), nx, ny); } parts.splice(i, 1); continue; }
        if (p.kind === 'spray') { parts.splice(i, 1); continue; }
        const [nx, ny] = T.normalAt(p.x, p.y);
        p.x = ox; p.y = oy;
        const vn = p.vx * nx + p.vy * ny;
        p.vx -= 1.5 * vn * nx; p.vy -= 1.5 * vn * ny;
        if (p.kind === 'organ') {
          const b = ORGANS[p.organ][4];
          const vt = p.vx * ny - p.vy * nx;
          p.vx = p.vx * (0.3 + b * 0.5); p.vy = p.vy * (0.3 + b * 0.5);
          p.spin = -vt / 6;
          if (Math.abs(vn) > 150 && p.organ !== 'horn' && p.organ !== 'ribs') stain(p.x, p.y, 3 + Math.abs(vn) / 120, nx, ny);
          if (Math.hypot(p.vx, p.vy) < 25) { p.vx = p.vy = 0; p.spin = 0; p.rest += dt; }
        } else { p.vx *= 0.7; p.vy *= 0.7; }
      }
    }
    for (let i = words.length - 1; i >= 0; i--) { words[i].t += dt; if (words[i].t > words[i].life) words.splice(i, 1); }
    for (const s of stains) {
      if (s.pool && s.r < s.max) s.r = Math.min(s.max, s.r + dt * 2.5);
      // runs trickle on, slowing as they go
      for (const d of s.runs || []) if (d.len < d.max) d.len = Math.min(d.max, d.len + d.v * dt * (1 - 0.7 * d.len / d.max));
    }
  }

  function drawStains(ctx, sx, sy, z, view) {
    for (const s of stains) {
      if (Math.abs(s.x - view.x) > view.w || Math.abs(s.y - view.y) > view.w) continue;
      ctx.save();
      ctx.translate(sx(s.x), sy(s.y));
      ctx.rotate(-s.a);
      ctx.scale(z, z);
      ctx.fillStyle = s.c;
      if (s.pool) { ctx.beginPath(); ctx.ellipse(0, 0, s.r * 1.4, s.r * 0.45, 0, 0, TAU); ctx.fill(); }
      ctx.beginPath();
      for (const [x, y, r] of s.drops) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
      ctx.fill();
      // a wet shine
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.ellipse(-s.r * 0.2, -s.r * 0.2, s.r * 0.35, s.r * 0.15, 0, 0, TAU); ctx.fill();
      ctx.restore();
      if (s.runs && s.runs.length) {
        // the runs go straight down the screen, from along the splat
        ctx.save(); ctx.strokeStyle = s.c; ctx.fillStyle = s.c; ctx.lineCap = 'round';
        for (const d of s.runs) {
          if (d.len < 0.5) continue;
          const X = sx(s.x + d.t * s.ny), Y = sy(s.y - d.t * s.nx);
          ctx.lineWidth = d.w * z;
          ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X, Y + d.len * z); ctx.stroke();
          ctx.beginPath(); ctx.arc(X, Y + d.len * z, d.w * z * 0.85, 0, TAU); ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  function draw(ctx, sx, sy, z) {
    for (const p of parts) {
      const k = 1 - p.t / p.life;
      const X = sx(p.x), Y = sy(p.y);
      if (p.kind === 'puff') {
        ctx.globalAlpha = k * 0.55; ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(X, Y, p.size * z * (1.5 - k * 0.5), 0, TAU); ctx.fill();
      } else if (p.kind === 'organ') {
        ctx.globalAlpha = Math.min(1, (p.life - p.t) / 2);
        drawOrgan(ctx, p, X, Y, z);
      } else if (p.kind === 'note') {
        ctx.globalAlpha = Math.min(1, k * 2); ctx.fillStyle = p.color;
        ctx.font = `700 ${Math.max(10, 16 * z)}px system-ui, sans-serif`; ctx.textAlign = 'center';
        if (p.glyph === '♥') ctx.fillText(p.glyph, X, Y); else drawNote(ctx, X, Y, Math.max(10, 16 * z), p.glyph === '♫', p.color);
      } else if (p.kind === 'poop' || p.kind === 'milk') {
        ctx.globalAlpha = Math.min(1, k * 3); ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(X, Y, Math.max(1, p.size * z), 0, TAU); ctx.fill();
      } else if (p.kind === 'blood') {
        // a drop, stretched out along the way it's flying
        ctx.globalAlpha = Math.min(1, k * 2.5); ctx.fillStyle = p.color;
        const r = Math.max(0.8, p.size * z * 0.55), sp = Math.hypot(p.vx, p.vy);
        ctx.beginPath(); ctx.ellipse(X, Y, r * (1 + Math.min(3, sp / 160)), r, Math.atan2(-p.vy, p.vx), 0, TAU); ctx.fill();
      } else {
        ctx.globalAlpha = Math.min(1, k * 2.5); ctx.fillStyle = p.color;
        const r = Math.max(0.8, p.size * z);
        ctx.fillRect(X - r / 2, Y - r / 2, r, r);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawWords(ctx, sx, sy, z, W, u = 1) {
    ctx.textAlign = 'center';
    for (const w of words) {
      const k = w.t / w.life;
      const s = Math.round(22 * u * w.size);
      ctx.font = `800 ${s}px system-ui, sans-serif`;
      ctx.globalAlpha = Math.min(1, (1 - k) * 3);
      const X = sx(w.x), Y = sy(w.y) - 40 - k * 50;
      ctx.lineWidth = 4 * u; ctx.strokeStyle = 'rgba(20,30,40,0.7)'; ctx.strokeText(w.text, X, Y);
      ctx.fillStyle = w.color; ctx.fillText(w.text, X, Y);
    }
    ctx.globalAlpha = 1;
  }

  return {
    puff, bits, blood, stain, pool, organ, say, step, draw, drawStains, drawWords, gore,
    clear() { parts.length = 0; words.length = 0; },
    spray(x, y, n, speed) { for (let i = 0; i < n; i++) { const a = rand(0.2, Math.PI - 0.2); add({ kind: 'spray', x: x + rand(-8, 8), y, vx: Math.cos(a) * speed * rand(0.2, 1), vy: Math.sin(a) * speed * rand(0.4, 1.2), life: rand(0.5, 1.2), t: 0, size: rand(1.5, 3), color: Math.random() < 0.5 ? '#d8ecfa' : '#9fd0f0' }); } },
    /** A huge cloud of powder in every colour, drifting and slowly settling. */
    powder(x, y, colors) {
      for (let i = 0; i < 220; i++) {
        const a = rand(0, TAU), v = rand(40, 520) * Math.sqrt(Math.random());
        add({ kind: 'puff', x: x + rand(-10, 10), y: y + rand(-10, 10), vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8 + 60, life: rand(1.6, 3.6), t: 0, size: rand(10, 30), color: colors[i % colors.length] });
      }
    },
    poop(x, y, vx, vy) { for (let i = 0; i < 26; i++) add({ kind: 'poop', x: x + rand(-4, 4), y: y + rand(-4, 4), vx: vx * rand(0.5, 1.3) + rand(-90, 90), vy: vy * rand(0.5, 1.3) + rand(-90, 90), life: rand(1.5, 3), t: 0, size: rand(1.5, 4), color: ['#5a3a1c', '#6e4824', '#7d5530'][i % 3] }); puff(x, y, 6, '#8a6a3a', 90, 6); },
    milk(x, y, vx, vy) { for (let i = 0; i < 5; i++) add({ kind: 'milk', x, y, vx: vx * rand(0.85, 1.15) + rand(-12, 12), vy: vy * rand(0.85, 1.15) + rand(-12, 12), life: 2, t: 0, size: rand(1.8, 3), color: '#fbfdff' }); },
    note(x, y) { add({ kind: 'note', x, y, vx: rand(-40, 40), vy: 30, life: rand(1.5, 2.5), t: 0, size: 1, color: ['#ffe27a', '#ff9ad5', '#9fd8ff', '#bff08f'][Math.floor(rand(0, 4))], glyph: Math.random() < 0.5 ? '♪' : '♫' }); },
    heart(x, y) { add({ kind: 'note', x, y, vx: rand(-50, 50), vy: rand(30, 70), life: rand(1.5, 2.5), t: 0, size: 1, color: ['#ff5c8a', '#ff8fb1', '#ff3d6e'][Math.floor(rand(0, 3))], glyph: '♥' }); },
    /** Sparks shed by something hot and fast, flying back along (vx, vy). */
    heat(x, y, vx, vy, n, k) { for (let i = 0; i < n; i++) add({ kind: 'spark', x: x + rand(-6, 6), y: y + rand(-6, 6), vx: -vx * rand(0.1, 0.35) + rand(-120, 120), vy: -vy * rand(0.1, 0.35) + rand(-120, 120), life: rand(0.2, 0.55), t: 0, size: rand(1.5, 3.2), color: ['#fff3b0', '#ffc24a', '#ff8a1c', '#ff5a14'][Math.floor(rand(0, 4 * k)) % 4] }); },
    /** Grey smoke, rising and spreading slowly. */
    smoke(x, y, n, size = 14) { for (let i = 0; i < n; i++) add({ kind: 'puff', x: x + rand(-10, 10), y: y + rand(-4, 4), vx: rand(-25, 25), vy: rand(30, 70), life: rand(1.8, 3.2), t: 0, size: size * rand(0.6, 1.3), color: ['#5c5752', '#77706a', '#3d3935'][Math.floor(rand(0, 3))] }); },
    /** Wisps of steam. */
    steam(x, y) { add({ kind: 'puff', x: x + rand(-8, 8), y, vx: rand(-8, 8), vy: rand(35, 60), life: rand(0.8, 1.4), t: 0, size: rand(3, 6), color: '#f4f4f4' }); },
    spark(x, y, n, color) { for (let i = 0; i < n; i++) { const a = rand(0, TAU); add({ kind: 'spark', x, y, vx: Math.cos(a) * rand(40, 140), vy: Math.sin(a) * rand(40, 140), life: rand(0.25, 0.5), t: 0, size: rand(1.5, 2.5), color }); } },
  };
}

function drawOrgan(ctx, p, X, Y, z) {
  const [l, w, c, dark] = ORGANS[p.organ];
  ctx.save();
  ctx.translate(X, Y); ctx.rotate(-p.a); ctx.scale(z, z);
  ctx.fillStyle = c; ctx.strokeStyle = dark; ctx.lineWidth = 0.8;
  ctx.beginPath();
  switch (p.organ) {
    case 'heart':
      ctx.moveTo(0, 3.5); ctx.bezierCurveTo(-5, 0, -4, -4.5, 0, -2.2); ctx.bezierCurveTo(4, -4.5, 5, 0, 0, 3.5);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#c9505a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-0.8, -2.5); ctx.lineTo(-1.4, -5); ctx.moveTo(0.9, -2.4); ctx.lineTo(1.8, -4.6); ctx.stroke();
      break;
    case 'lung':
      ctx.ellipse(0, 0, l, w, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(140,40,50,0.6)'; ctx.beginPath(); ctx.moveTo(-l * 0.7, 0); ctx.quadraticCurveTo(0, -w * 0.6, l * 0.7, 0); ctx.moveTo(-2, 0.5); ctx.lineTo(-1, 2.5); ctx.moveTo(2, 0); ctx.lineTo(3, 2); ctx.stroke();
      break;
    case 'liver': ctx.moveTo(-l, 0); ctx.quadraticCurveTo(-l * 0.4, -w * 1.6, l, -w * 0.4); ctx.quadraticCurveTo(l * 0.3, w * 1.2, -l, 0); ctx.fill(); ctx.stroke(); break;
    case 'kidney': ctx.ellipse(0, 0, l, w, 0, 0.6, TAU - 0.6); ctx.quadraticCurveTo(l * 0.2, 0, l * Math.cos(0.6), w * Math.sin(0.6)); ctx.fill(); ctx.stroke(); break;
    case 'ribs':
      ctx.strokeStyle = c; ctx.lineWidth = 1.3;
      ctx.moveTo(-l, 0); ctx.lineTo(l, 0);
      for (let i = -3; i <= 3; i++) { const x = i * 2.3; ctx.moveTo(x, 0); ctx.quadraticCurveTo(x + 3, w * 0.8, x + 1, w * 1.1); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x + 3, -w * 0.8, x + 1, -w * 1.1); }
      ctx.stroke();
      break;
    case 'horn': ctx.restore(); ctx.save(); ctx.translate(X, Y); ctx.rotate(-p.a); ctx.scale(z, -z); ctx.translate(4, -5); hornPath(ctx); ctx.fillStyle = HORN; ctx.fill(); break;
    case 'eye':
      ctx.arc(0, 0, 2.6, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1a1a1a'; ctx.beginPath(); ctx.arc(1.2, 0, 1.1, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#a3121a'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(-2.4, 0); ctx.quadraticCurveTo(-4, 1.2, -5.5, 0.3); ctx.stroke();
      break;
  }
  ctx.restore();
}
