// A chapter's look: its landmark in the distance, trees of its kind, props on the tops
// (chalets, pagodas, torii gates, prayer flags…), animals wandering about, the birds that
// knock Jeremy about, and the weather. All for show (Math.random is fine), except where the
// birds are, which comes from the simulation (birdAt).
import { birdAt } from '../sim/hazards.js';
import { drawEagle, drawCritter, FLIERS } from './critters.js';
import { hash, noise1 } from '../sim/rng.js';

const TAU = Math.PI * 2;
const rand = (a, b) => a + (b - a) * Math.random();
const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
};

/** hex a blended towards hex b by t. */
const mix = (a, b, t) => {
  const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16);
  const c = (sh) => Math.round(((p >> sh) & 255) * (1 - t) + ((q >> sh) & 255) * t);
  return `rgb(${c(16)},${c(8)},${c(0)})`;
};

export function createWorld(T, ch, level) {
  const seed = T.seed;
  const rnd = (i) => hash(i * 7 + 3, seed + 900);
  const weatherOn = ch.weather.kind !== 'clear' && level >= (ch.weather.from || 1);
  const weather = weatherOn ? ch.weather : { kind: 'clear', strength: 0 };

  // --- animals: some on the summit, some down in the canyons, fliers in the air ----------
  const critters = [];
  const kinds = ch.animals;
  if (kinds.length) {
    T.canyons.forEach((c, k) => {
      for (let i = 0; i < 2; i++) {
        const kind = kinds[(k + i) % kinds.length];
        const x = c.x0 + (c.x1 - c.x0) * (0.25 + 0.5 * rnd(k * 5 + i + 10));
        critters.push({ kind, x, x0: x - 160, x1: x + 160, dir: i ? 1 : -1, t: rnd(k + 20) * 10, eat: 0, flier: !!FLIERS[kind], y: Math.min(c.left.y, c.right.y) - 300 - 200 * rnd(k + 30) });
      }
    });
    // penguins and monkeys on the spike tops too
    if (kinds.includes('penguin') || kinds.includes('monkey')) {
      T.platforms.forEach((p, i) => {
        if (p.kind !== 'spike' || rnd(i + 50) > 0.3 || p.x1 - p.x0 < 50) return;
        critters.push({ kind: kinds[0], x: p.x1 - 14, x0: p.x1 - 14, x1: p.x1 - 14, dir: -1, t: rnd(i) * 10, eat: 0, flier: false, still: true });
      });
    }
  }

  function stepCritters(dt, goat) {
    for (const c of critters) {
      c.t += dt;
      if (c.flier) { c.x += c.dir * 60 * dt; if (c.x > c.x1 + 600 || c.x < c.x0 - 600) c.dir *= -1; continue; }
      if (c.still) continue;
      // wander, stop to graze, and shy away from a goat landing beside them
      if (goat && Math.abs(goat.x - c.x) < 50 && Math.abs(goat.y - T.surfaceY(c.x)) < 40) { c.dir = goat.x < c.x ? 1 : -1; c.eat = 0; }
      if (c.eat > 0) { c.eat -= dt; continue; }
      c.x += c.dir * 14 * dt;
      if (c.x > c.x1) c.dir = -1; else if (c.x < c.x0) c.dir = 1;
      if (Math.random() < dt * 0.15) c.eat = rand(2, 6);
    }
  }

  // --- the landmark, between the distant ranges -------------------------------------------
  // the landmark is drawn on a layer of its own, so its foot can fade into the haze without
  // tinting what is behind it
  let layer = null;
  function far(main, W, H, view) {
    const cw = main.canvas.width, chh = main.canvas.height;
    if (!layer) layer = document.createElement('canvas');
    if (layer.width !== cw || layer.height !== chh) { layer.width = cw; layer.height = chh; }
    const ctx = layer.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cw, chh);
    ctx.setTransform(main.getTransform());
    const mists = [];
    const k = W / 1280;
    const X = W / 2 + (T.L * 0.09 - view.x * 0.18) * k / 1.5;
    const Y = H * 0.7 + (view.y - T.base) * 0.18 * 0.12;
    const S = Math.min(W, H * 1.6) * 0.32;
    const col = ch.ranges[1], dark = shade(col, 0.82), light = shade(col, 1.1);
    const snow = 'rgba(246,250,255,0.92)';
    // a mountain's foot fades into the haze of the farthest range, so it never shows a hard base
    const foot = (x0, x1, up = 0.4) => {
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      const g = ctx.createLinearGradient(0, Y - S * up, 0, Y);
      g.addColorStop(0, ch.ranges[0] + '00'); g.addColorStop(1, ch.ranges[0]);
      ctx.fillStyle = g; ctx.fillRect(x0 - S, Y - S * up, x1 - x0 + 2 * S, S * up + 1);
      ctx.restore();
      mists.push([x0, x1]);
    };
    ctx.save();
    switch (ch.landmark) {
      case 'matterhorn': {
        // the crooked pyramid, its tip bent back
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(X - S * 0.9, Y); ctx.lineTo(X - S * 0.1, Y - S * 1.05); ctx.lineTo(X + S * 0.02, Y - S * 1.12); ctx.lineTo(X + S * 0.12, Y - S * 0.95); ctx.lineTo(X + S * 0.95, Y); ctx.fill();
        ctx.fillStyle = dark;
        ctx.beginPath(); ctx.moveTo(X + S * 0.02, Y - S * 1.12); ctx.lineTo(X + S * 0.12, Y - S * 0.95); ctx.lineTo(X + S * 0.95, Y); ctx.lineTo(X + S * 0.1, Y); ctx.fill();
        ctx.fillStyle = snow;
        ctx.beginPath(); ctx.moveTo(X - S * 0.1, Y - S * 1.05); ctx.lineTo(X + S * 0.02, Y - S * 1.12); ctx.lineTo(X + S * 0.12, Y - S * 0.95); ctx.lineTo(X + S * 0.3, Y - S * 0.72);
        for (let i = 0; i <= 6; i++) ctx.lineTo(X + S * (0.3 - i * 0.12), Y - S * (0.72 - (i % 2) * 0.08));
        ctx.fill();
        foot(X - S, X + S);
        break;
      }
      case 'everest': {
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(X - S * 1.4, Y); ctx.lineTo(X - S * 0.5, Y - S * 0.8); ctx.lineTo(X - S * 0.25, Y - S * 0.72); ctx.lineTo(X, Y - S * 1.3); ctx.lineTo(X + S * 0.4, Y - S * 0.85); ctx.lineTo(X + S * 0.7, Y - S * 0.95); ctx.lineTo(X + S * 1.5, Y); ctx.fill();
        ctx.fillStyle = snow;
        ctx.beginPath(); ctx.moveTo(X - S * 0.5, Y - S * 0.8); ctx.lineTo(X - S * 0.25, Y - S * 0.72); ctx.lineTo(X, Y - S * 1.3); ctx.lineTo(X + S * 0.4, Y - S * 0.85); ctx.lineTo(X + S * 0.7, Y - S * 0.95); ctx.lineTo(X + S * 0.9, Y - S * 0.7);
        for (let i = 0; i <= 10; i++) ctx.lineTo(X + S * (0.9 - i * 0.16), Y - S * (0.6 - (i % 2) * 0.1));
        ctx.fill();
        foot(X - S * 1.5, X + S * 1.6);
        // the plume blowing off the summit
        const t = performance.now() / 1000;
        for (let i = 0; i < 6; i++) {
          const u = ((t * 0.05 + i / 6) % 1);
          ctx.fillStyle = `rgba(255,255,255,${0.35 * (1 - u)})`;
          ctx.beginPath(); ctx.ellipse(X + S * (0.1 + u * 0.9), Y - S * (1.28 - u * 0.1), S * (0.06 + u * 0.18), S * (0.03 + u * 0.05), 0, 0, TAU); ctx.fill();
        }
        break;
      }
      case 'fuji': {
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(X - S * 1.5, Y); ctx.quadraticCurveTo(X - S * 0.4, Y - S * 0.6, X - S * 0.18, Y - S * 0.85); ctx.lineTo(X + S * 0.18, Y - S * 0.85); ctx.quadraticCurveTo(X + S * 0.4, Y - S * 0.6, X + S * 1.5, Y); ctx.fill();
        ctx.fillStyle = snow;
        ctx.beginPath(); ctx.moveTo(X - S * 0.18, Y - S * 0.85); ctx.lineTo(X + S * 0.18, Y - S * 0.85); ctx.lineTo(X + S * 0.42, Y - S * 0.56);
        for (let i = 0; i <= 8; i++) ctx.lineTo(X + S * (0.42 - i * 0.105), Y - S * (0.56 + (i % 2 ? 0.1 : 0) - Math.abs(i - 4) * 0.01));
        ctx.fill();
        foot(X - S * 1.5, X + S * 1.5, 0.3);
        // Tokyo, far off before it
        ctx.fillStyle = shade(ch.ranges[0], 0.9);
        for (let i = 0; i < 26; i++) {
          const bx = X - S * 2.4 + i * S * 0.09, bh = S * (0.06 + 0.14 * hash(i, 77));
          ctx.fillRect(bx, Y - bh, S * 0.07, bh);
        }
        // a red and white lattice tower
        ctx.strokeStyle = '#d2553e'; ctx.lineWidth = Math.max(1, S * 0.008);
        const tx = X - S * 1.5;
        ctx.beginPath(); ctx.moveTo(tx - S * 0.05, Y); ctx.lineTo(tx, Y - S * 0.42); ctx.lineTo(tx + S * 0.05, Y);
        for (let i = 1; i < 6; i++) { const yy = Y - S * 0.07 * i, hw = S * 0.05 * (1 - i / 6); ctx.moveTo(tx - hw, yy); ctx.lineTo(tx + hw, yy); }
        ctx.stroke();
        break;
      }
      case 'pyramids': {
        const pyr = (px, ps) => {
          ctx.fillStyle = '#d9b57a'; ctx.beginPath(); ctx.moveTo(px - ps, Y); ctx.lineTo(px, Y - ps * 0.95); ctx.lineTo(px + ps, Y); ctx.fill();
          ctx.fillStyle = '#b98f56'; ctx.beginPath(); ctx.moveTo(px, Y - ps * 0.95); ctx.lineTo(px + ps, Y); ctx.lineTo(px + ps * 0.25, Y); ctx.fill();
        };
        pyr(X - S * 0.9, S * 0.45); pyr(X + S * 0.7, S * 0.35); pyr(X, S * 0.7);
        break;
      }
      case 'machu': {
        // Huayna Picchu's steep sugarloaf, the saddle with its terraces, and the old stone city
        const green = mix('#5e7d55', col, 0.45), greenD = mix('#4a6545', col, 0.45);
        ctx.fillStyle = green;
        ctx.beginPath(); ctx.moveTo(X - S * 0.05, Y);
        ctx.bezierCurveTo(X + S * 0.05, Y - S * 0.6, X + S * 0.12, Y - S * 1.02, X + S * 0.3, Y - S * 1.02);
        ctx.bezierCurveTo(X + S * 0.46, Y - S * 1.02, X + S * 0.5, Y - S * 0.6, X + S * 0.75, Y); ctx.fill();
        ctx.fillStyle = greenD;
        ctx.beginPath(); ctx.moveTo(X + S * 0.3, Y - S * 1.02); ctx.bezierCurveTo(X + S * 0.46, Y - S * 1.02, X + S * 0.5, Y - S * 0.6, X + S * 0.75, Y); ctx.lineTo(X + S * 0.42, Y); ctx.fill();
        // the saddle
        ctx.fillStyle = green;
        ctx.beginPath(); ctx.moveTo(X - S * 1.2, Y); ctx.lineTo(X - S * 0.85, Y - S * 0.3); ctx.lineTo(X - S * 0.12, Y - S * 0.34); ctx.lineTo(X + S * 0.1, Y - S * 0.15); ctx.lineTo(X + S * 0.2, Y); ctx.fill();
        // terraces stepping down its left flank
        ctx.strokeStyle = mix('#8fb06e', col, 0.35); ctx.lineWidth = Math.max(1, S * 0.008);
        ctx.beginPath();
        for (let i = 0; i < 6; i++) { const yy = Y - S * (0.28 - i * 0.045); ctx.moveTo(X - S * (0.86 + i * 0.045), yy); ctx.lineTo(X - S * 0.55, yy); }
        ctx.stroke();
        // the city: grey stone houses with steep roofs
        for (let i = 0; i < 11; i++) {
          const bx = X - S * (0.78 - i * 0.058), bw = S * 0.04, bh = S * (0.03 + 0.02 * hash(i, 91));
          const by = Y - S * 0.31 - (i > 3 && i < 7 ? S * 0.02 : 0);
          ctx.fillStyle = mix('#c9c2b4', col, 0.3); ctx.fillRect(bx, by - bh, bw, bh);
          ctx.fillStyle = mix('#6b5a44', col, 0.35);
          ctx.beginPath(); ctx.moveTo(bx - S * 0.004, by - bh); ctx.lineTo(bx + bw / 2, by - bh - S * 0.03); ctx.lineTo(bx + bw + S * 0.004, by - bh); ctx.fill();
        }
        foot(X - S * 1.3, X + S * 0.85, 0.2);
        break;
      }
      case 'pillars': {
        // karst pillars fading into the mist, in three rows
        for (let row = 0; row < 3; row++) {
          ctx.fillStyle = shade(ch.ranges[row], 0.95);
          for (let i = 0; i < 9; i++) {
            const px = X - S * 2 + i * S * 0.5 + row * S * 0.2 + hash(i, row + 40) * S * 0.2;
            const ph = S * (0.5 + hash(i, row + 50) * 0.6) * (1 - row * 0.15), pw = S * (0.07 + 0.06 * hash(i, row + 60));
            ctx.beginPath(); ctx.moveTo(px - pw, Y + row * S * 0.05); ctx.lineTo(px - pw * 0.8, Y - ph); ctx.quadraticCurveTo(px, Y - ph - pw * 0.6, px + pw * 0.8, Y - ph); ctx.lineTo(px + pw, Y + row * S * 0.05); ctx.fill();
            ctx.fillStyle = shade('#5b7a5a', 1 + row * 0.15);
            ctx.beginPath(); ctx.ellipse(px, Y - ph - pw * 0.25, pw * 0.9, pw * 0.4, 0, 0, TAU); ctx.fill();
            ctx.fillStyle = shade(ch.ranges[row], 0.95);
          }
          ctx.fillStyle = 'rgba(225,232,236,0.4)'; ctx.fillRect(0, Y - S * 0.25 + row * S * 0.05, W, S * 0.5);
        }
        break;
      }
      case 'icebergs': {
        ctx.fillStyle = '#5b86a8'; ctx.fillRect(0, Y - S * 0.02, W, S * 0.5);
        for (let i = 0; i < 6; i++) {
          const bx = X - S * 2 + i * S * 0.8 + hash(i, 33) * S * 0.3, bw = S * (0.2 + hash(i, 34) * 0.3), bh = S * (0.1 + hash(i, 35) * 0.2);
          ctx.fillStyle = '#f2f7fb'; ctx.beginPath(); ctx.moveTo(bx - bw, Y); ctx.lineTo(bx - bw * 0.8, Y - bh); ctx.lineTo(bx + bw * 0.7, Y - bh * 1.05); ctx.lineTo(bx + bw, Y); ctx.fill();
          ctx.fillStyle = '#c4dcec'; ctx.fillRect(bx - bw * 0.2, Y - bh, bw * 0.1, bh);
        }
        break;
      }
      case 'lake': {
        ctx.fillStyle = '#3fb3c0'; ctx.fillRect(0, Y - S * 0.02, W, S * 0.4);
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        for (let i = 0; i < 12; i++) ctx.fillRect((X + i * S * 0.37) % W, Y + S * (0.03 + (i % 4) * 0.04), S * 0.2, 2);
        ctx.fillStyle = '#2f5a44';
        for (let i = 0; i < 60; i++) {
          const px = (i / 60) * W, ph = S * (0.05 + 0.05 * hash(i, 71));
          ctx.beginPath(); ctx.moveTo(px - ph * 0.3, Y); ctx.lineTo(px, Y - ph); ctx.lineTo(px + ph * 0.3, Y); ctx.fill();
        }
        break;
      }
    }
    ctx.restore();
    main.save(); main.setTransform(1, 0, 0, 1, 0, 0); main.drawImage(layer, 0, 0); main.restore();
    // below each foot, mist that thins downwards and towards the sides
    for (const [x0, x1] of mists) {
      const d = main.createLinearGradient(0, Y - 2, 0, Y + S * 0.5);
      d.addColorStop(0, ch.ranges[0]); d.addColorStop(1, ch.ranges[0] + '00');
      main.fillStyle = d;
      const n = 24, w = (x1 - x0) / n;
      for (let i = 0; i < n; i++) {
        const e = Math.min(1, Math.min(i + 0.5, n - i - 0.5) / (n * 0.2));
        main.globalAlpha = e * e * (3 - 2 * e);
        main.fillRect(x0 + i * w - 0.5, Y - 2, w + 1, S * 0.5 + 2);
      }
      main.globalAlpha = 1;
    }
  }

  // --- trees ---------------------------------------------------------------------------
  const treeKind = ch.trees;
  function drawTree(ctx, tr, X, Y, z, t) {
    const h = tr.h * z, w = h * tr.w;
    switch (treeKind) {
      case 'palm': {
        ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = Math.max(1, h * 0.06); ctx.lineCap = 'round';
        const tx = X + h * 0.18, ty = Y - h;
        ctx.beginPath(); ctx.moveTo(X, Y); ctx.quadraticCurveTo(X, Y - h * 0.6, tx, ty); ctx.stroke();
        ctx.strokeStyle = '#3f7a3a'; ctx.lineWidth = Math.max(1, h * 0.05);
        for (let i = 0; i < 6; i++) {
          const a = -Math.PI / 2 + (i - 2.5) * 0.55 + Math.sin(t * 1.5 + i) * 0.05;
          ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + Math.cos(a) * h * 0.3, ty + Math.sin(a) * h * 0.3 - h * 0.05, tx + Math.cos(a) * h * 0.45, ty + Math.sin(a) * h * 0.2 + h * 0.12); ctx.stroke();
        }
        break;
      }
      case 'bamboo': {
        for (let i = 0; i < 4; i++) {
          const bx = X + (i - 1.5) * w * 0.25, bh = h * (0.8 + 0.3 * ((i * 37) % 7) / 7);
          ctx.strokeStyle = i % 2 ? '#6f9a4a' : '#87b05a'; ctx.lineWidth = Math.max(1, w * 0.07);
          ctx.beginPath(); ctx.moveTo(bx, Y); ctx.lineTo(bx + Math.sin(t + i) * w * 0.05, Y - bh); ctx.stroke();
          ctx.fillStyle = '#5f8f3e';
          for (let j = 1; j < 4; j++) { ctx.beginPath(); ctx.ellipse(bx + w * 0.12, Y - bh * j / 4, w * 0.16, w * 0.04, -0.4, 0, TAU); ctx.fill(); }
        }
        break;
      }
      case 'broadleaf': case 'cherry': {
        ctx.fillStyle = '#5a4030'; ctx.fillRect(X - w * 0.06, Y - h * 0.5, w * 0.12, h * 0.5);
        const cols = treeKind === 'cherry' ? ['#f2b8c6', '#f7d0da', '#e9a3b6'] : ['#3f6e3a', '#4e8244', '#5d9450'];
        for (let i = 0; i < 5; i++) {
          ctx.fillStyle = cols[i % 3];
          ctx.beginPath(); ctx.arc(X + (i - 2) * w * 0.18, Y - h * (0.62 + (i % 2) * 0.16), w * 0.32, 0, TAU); ctx.fill();
        }
        break;
      }
      default: {
        ctx.fillStyle = '#4b3a2a';
        ctx.fillRect(X - w * 0.07, Y - h * 0.2, w * 0.14, h * 0.22);
        const dark = tr.kind ? '#2e5a3e' : '#264d36', light = tr.kind ? '#3f7350' : '#356246';
        for (let i = 0; i < 4; i++) {
          const ty = Y - h * (0.15 + i * 0.21), tw = w * (1 - i * 0.2);
          ctx.fillStyle = dark;
          ctx.beginPath(); ctx.moveTo(X, ty - h * 0.34); ctx.lineTo(X - tw / 2, ty); ctx.lineTo(X + tw / 2, ty); ctx.closePath(); ctx.fill();
          ctx.fillStyle = light;
          ctx.beginPath(); ctx.moveTo(X, ty - h * 0.34); ctx.lineTo(X - tw / 2, ty); ctx.lineTo(X - tw * 0.05, ty); ctx.closePath(); ctx.fill();
          if (tr.snow) { ctx.fillStyle = 'rgba(245,250,255,0.9)'; ctx.beginPath(); ctx.moveTo(X, ty - h * 0.34); ctx.lineTo(X - tw * 0.22, ty - h * 0.2); ctx.lineTo(X + tw * 0.22, ty - h * 0.2); ctx.closePath(); ctx.fill(); }
        }
      }
    }
  }
  // trees: the canyon floors, and for pillars, the tops' edges too
  const trees = treeKind === 'none' ? [] : T.trees.map((tr) => ({ ...tr, snow: tr.y > T.snowY(tr.x) - 260 }));
  if (ch.style === 'pillar') {
    T.platforms.forEach((p, i) => {
      if (p.kind !== 'spike') return;
      for (const [x, k] of [[p.x0 + 6, 1], [p.x1 - 6, 2]]) if (rnd(i * 3 + k) < 0.7) trees.push({ x, y: p.y, h: 50 + 40 * rnd(i * 3 + k + 7), w: 0.4, kind: 0 });
    });
  }

  // --- the rock's details: grass tufts and flowers, stones, cracks, drips (or icicles), worms
  // Laid out once from the level's shape; each is { kind, x, y, ... }, sorted by x.
  const [gr, gg, gb] = ch.cover.grass;
  const grassy = gg > gr + 20 && gg > gb + 20, cold = ch.id === 'antarctica' || ch.id === 'everest', dry = ch.id === 'sahara';
  const grassCol = `rgb(${gr},${gg},${gb})`, grassDark = `rgb(${gr * 0.7 | 0},${gg * 0.7 | 0},${gb * 0.7 | 0})`;
  const details = [];
  for (let x = 20, i = 0; x < T.L; x += 9 + 14 * rnd(i + 4000), i++) {
    const y = T.surfaceY(x);
    const [nx, ny] = T.normalAt(x, y - 1);
    const r = rnd(i + 5000), snowy = y > T.snowY(x) - 40;
    if (ny > 0.8) {
      if (!snowy && grassy) {
        const lush = y < T.treeY(x) + 200 ? 1 : 0.5;
        if (r < 0.5 * lush) details.push({ kind: 'tuft', x, y, h: 7 + 10 * rnd(i + 6000), n: 3 + (i % 3), bite: 0 });
        else if (r < 0.58) details.push({ kind: 'flower', x, y, h: 6 + 5 * rnd(i + 6100), c: ['#f2d34a', '#e9eef5', '#d978b6', '#7da8e8'][i % 4] });
        else if (r < 0.62) details.push({ kind: 'worm', x, y, ph: rnd(i + 6200) * 10 });
      } else if (!snowy && dry && r < 0.12) details.push({ kind: 'scrub', x, y, h: 5 + 5 * rnd(i + 6300) });
      if (r > 0.9) details.push({ kind: 'stone', x, y, w: 2 + 4 * rnd(i + 6400), s: rnd(i + 6500) });
    } else if (Math.abs(nx) > 0.6 && r < 0.35) {
      // a crack running into the rock from its face
      const pts = [[x, y]];
      let cx = x - nx * 2, cy = y - 2;
      const n = 3 + (i % 3);
      for (let k = 0; k < n; k++) { cx -= nx * (5 + 6 * rnd(i * 9 + k)); cy -= 4 + 8 * rnd(i * 11 + k); pts.push([cx + (rnd(i * 13 + k) - 0.5) * 6, cy]); }
      details.push({ kind: 'crack', x, y, pts });
    } else if (Math.abs(nx) > 0.6 && r > 0.93 && !dry) {
      // a drip, or an icicle where it's cold: hangs off the face and falls clear of it
      const ox = x + nx * 3;
      let fall = 0;
      while (fall < 160 && T.sample(ox, y - fall - 4) < 0) fall += 4;
      details.push(cold ? { kind: 'icicle', x: ox, y, h: 6 + 10 * rnd(i + 6600) } : { kind: 'drip', x: ox, y, fall, ph: rnd(i + 6700) * 3, p: 1.2 + 2 * rnd(i + 6800) });
    }
  }

  /** The nearest uneaten tuft within reach of x, for grazing. */
  function grassAt(x, reach = 14) {
    let best = null;
    for (const d of details) if (d.kind === 'tuft' && d.bite < 0.8 && Math.abs(d.x - x) < reach && (!best || Math.abs(d.x - x) < Math.abs(best.x - x))) best = d;
    return best;
  }

  function drawDetails(ctx, sx, sy, z, x0, x1, t) {
    // the first one in view, by bisection
    let lo = 0, hi = details.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (details[m].x < x0) lo = m + 1; else hi = m; }
    ctx.lineCap = 'round';
    for (let i = lo; i < details.length && details[i].x < x1; i++) {
      const d = details[i], X = sx(d.x), Y = sy(d.y);
      switch (d.kind) {
        case 'tuft': {
          const h = d.h * (1 - d.bite * 0.8) * z;
          ctx.strokeStyle = i % 2 ? grassCol : grassDark; ctx.lineWidth = Math.max(1, 1.3 * z);
          ctx.beginPath();
          for (let k = 0; k < d.n; k++) {
            const a = (k / (d.n - 1) - 0.5) * 1.1 + Math.sin(t * 1.7 + d.x * 0.05) * 0.12;
            ctx.moveTo(X + (k - d.n / 2) * 1.2 * z, Y + z); ctx.lineTo(X + Math.sin(a) * h, Y - Math.cos(a) * h);
          }
          ctx.stroke();
          break;
        }
        case 'flower': {
          const sway = Math.sin(t * 1.5 + d.x * 0.07) * 1.2 * z, h = d.h * z;
          ctx.strokeStyle = grassDark; ctx.lineWidth = Math.max(1, z);
          ctx.beginPath(); ctx.moveTo(X, Y + z); ctx.lineTo(X + sway, Y - h); ctx.stroke();
          ctx.fillStyle = d.c; ctx.beginPath(); ctx.arc(X + sway, Y - h, 1.8 * z, 0, TAU); ctx.fill();
          break;
        }
        case 'scrub': {
          ctx.strokeStyle = '#8a7046'; ctx.lineWidth = Math.max(1, z);
          ctx.beginPath();
          for (let k = -2; k <= 2; k++) { ctx.moveTo(X, Y + z); ctx.lineTo(X + k * d.h * 0.35 * z, Y - d.h * (1 - Math.abs(k) * 0.2) * z); }
          ctx.stroke();
          break;
        }
        case 'stone': {
          ctx.fillStyle = d.s > 0.5 ? 'rgba(70,64,58,0.55)' : 'rgba(210,204,196,0.6)';
          ctx.beginPath(); ctx.ellipse(X, Y, d.w * z, d.w * 0.6 * z, 0, Math.PI, TAU); ctx.fill();
          break;
        }
        case 'worm': {
          // pops up, wriggles about and ducks back down again
          const cyc = (t * 0.25 + d.ph) % 1, up = cyc < 0.6 ? Math.sin(cyc / 0.6 * Math.PI) : 0;
          if (up < 0.05) break;
          ctx.strokeStyle = '#d98a8a'; ctx.lineWidth = Math.max(1.2, 2 * z);
          ctx.beginPath(); ctx.moveTo(X, Y + z);
          for (let k = 1; k <= 4; k++) ctx.lineTo(X + Math.sin(t * 7 + k + d.ph) * 1.5 * z * k / 4, Y - k * 2.2 * up * z);
          ctx.stroke();
          break;
        }
        case 'crack': {
          ctx.strokeStyle = 'rgba(30,24,20,0.45)'; ctx.lineWidth = Math.max(1, 1.2 * z);
          ctx.beginPath(); ctx.moveTo(sx(d.pts[0][0]), sy(d.pts[0][1]));
          for (const [px, py] of d.pts) ctx.lineTo(sx(px), sy(py));
          ctx.stroke();
          break;
        }
        case 'icicle': {
          ctx.fillStyle = 'rgba(220,240,252,0.85)';
          ctx.beginPath(); ctx.moveTo(X - 2 * z, Y); ctx.lineTo(X + 2 * z, Y); ctx.lineTo(X, Y + d.h * z); ctx.fill();
          break;
        }
        case 'drip': {
          // a wet streak, and drops that gather, fall and vanish
          ctx.strokeStyle = 'rgba(40,50,60,0.25)'; ctx.lineWidth = Math.max(1, 2 * z);
          ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X, Y + Math.min(30, d.fall) * z); ctx.stroke();
          const u = ((t + d.ph) % d.p) / d.p;
          const fall = u < 0.4 ? 0 : ((u - 0.4) / 0.6) ** 2 * d.fall;
          if (fall < d.fall) {
            ctx.fillStyle = 'rgba(190,225,250,0.9)';
            ctx.beginPath(); ctx.arc(X, Y + (fall + 1.5) * z, (u < 0.4 ? 0.6 + u * 2.5 : 1.6) * z, 0, TAU); ctx.fill();
          }
          break;
        }
      }
    }
  }

  // --- props on the tops ---------------------------------------------------------------
  const props = [];
  {
    const s = T.platforms[0], f = T.finish;
    props.push({ kind: ch.props[0], x: s.x0 + 110, y: s.y, s: 1 });
    props.push({ kind: ch.props[1], x: f.x0 + 200, y: f.y, s: 1 });
    if (ch.props.includes('prayerflags')) {
      for (let i = 1; i < T.platforms.length - 1; i++) {
        const a = T.platforms[i], b = T.platforms[i + 1];
        if (a.group === b.group && rnd(i + 80) < 0.5) props.push({ kind: 'prayerline', x: (a.x0 + a.x1) / 2, y: a.y, x2: (b.x0 + b.x1) / 2, y2: b.y });
      }
    } else if (ch.props[1] === 'lantern' || ch.props[1] === 'torii') {
      T.platforms.forEach((p, i) => { if (p.kind === 'spike' && p.x1 - p.x0 > 70 && rnd(i + 90) < 0.25) props.push({ kind: 'lantern', x: p.x0 + 12, y: p.y, s: 0.8 }); });
    }
  }

  function drawProp(ctx, pr, sx, sy, z, t) {
    const X = sx(pr.x), Y = sy(pr.y);
    ctx.save();
    ctx.translate(X, Y); ctx.scale(z * (pr.s || 1), z * (pr.s || 1));
    switch (pr.kind) {
      case 'chalet': case 'cabin': {
        const log = pr.kind === 'cabin';
        ctx.fillStyle = log ? '#7a5434' : '#8a5a34'; ctx.fillRect(-45, -60, 90, 60);
        ctx.fillStyle = log ? '#5a3c22' : '#f4efe4';
        if (log) for (let i = 0; i < 6; i++) ctx.fillRect(-45, -58 + i * 10, 90, 2);
        else { ctx.fillRect(-45, -30, 90, 30); }
        ctx.fillStyle = '#6b3a22'; ctx.beginPath(); ctx.moveTo(-58, -58); ctx.lineTo(0, -98); ctx.lineTo(58, -58); ctx.fill();
        ctx.fillStyle = 'rgba(246,250,255,0.95)'; ctx.beginPath(); ctx.moveTo(-58, -58); ctx.lineTo(0, -98); ctx.lineTo(58, -58); ctx.lineTo(46, -62); ctx.lineTo(0, -92); ctx.lineTo(-46, -62); ctx.fill();
        ctx.fillStyle = '#ffe9a8'; ctx.fillRect(-30, -50, 16, 14); ctx.fillRect(14, -50, 16, 14);
        ctx.fillStyle = '#d94c3a'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-26 + i * 4, -34, 2.4, 0, TAU); ctx.arc(18 + i * 4, -34, 2.4, 0, TAU); ctx.fill(); }
        ctx.fillStyle = '#4a2e1a'; ctx.fillRect(-7, -26, 14, 26);
        if (!log) { ctx.fillStyle = '#d23b2e'; ctx.fillRect(-56, -120, 4, 62); ctx.fillRect(-52, -120, 24, 16); ctx.fillStyle = '#fff'; ctx.fillRect(-43, -117, 6, 10); ctx.fillRect(-45, -115, 10, 6); }
        break;
      }
      case 'totem': {
        const cols = ['#c94c3a', '#2f6db3', '#e8b528', '#3a7a4a'];
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = cols[i]; ctx.fillRect(-10, -24 * (i + 1), 20, 24);
          ctx.fillStyle = '#1b1715'; ctx.fillRect(-6, -24 * (i + 1) + 6, 4, 4); ctx.fillRect(2, -24 * (i + 1) + 6, 4, 4); ctx.fillRect(-5, -24 * (i + 1) + 15, 10, 3);
        }
        ctx.fillStyle = cols[0]; ctx.beginPath(); ctx.moveTo(-30, -96); ctx.lineTo(0, -88); ctx.lineTo(30, -96); ctx.lineTo(0, -104); ctx.fill();
        break;
      }
      case 'ruin': case 'terrace': {
        ctx.fillStyle = '#9a8f7e';
        for (let r = 0; r < 4; r++) for (let c = 0; c < 6 - r; c++) ctx.fillRect(-60 + c * 20 + r * 10 + (r % 2) * 4, -12 * (r + 1), 18, 10);
        ctx.fillStyle = '#7a705f'; ctx.fillRect(30, -60, 30, 60); ctx.fillStyle = '#3a342c'; ctx.fillRect(38, -45, 14, 22);
        break;
      }
      case 'obelisk': {
        ctx.fillStyle = '#d2ab72'; ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-6, -110); ctx.lineTo(0, -120); ctx.lineTo(6, -110); ctx.lineTo(9, 0); ctx.fill();
        ctx.fillStyle = '#a8844e'; for (let i = 0; i < 8; i++) ctx.fillRect(-3, -100 + i * 11, 6, 3);
        break;
      }
      case 'tent': {
        const bright = ch.id === 'everest';
        ctx.fillStyle = bright ? '#e8742a' : '#e9dcc0';
        ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(0, -40); ctx.lineTo(40, 0); ctx.fill();
        ctx.fillStyle = bright ? '#c45a1a' : '#c9b48e'; ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(40, 0); ctx.lineTo(12, 0); ctx.fill();
        ctx.fillStyle = '#3a2e24'; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(0, -20); ctx.lineTo(8, 0); ctx.fill();
        if (bright) { ctx.fillStyle = '#e8b528'; ctx.beginPath(); ctx.moveTo(50, 0); ctx.lineTo(80, -30); ctx.lineTo(110, 0); ctx.fill(); }
        break;
      }
      case 'pagoda': {
        for (let i = 0; i < 4; i++) {
          const w = 60 - i * 12, y = -i * 34;
          ctx.fillStyle = '#b8352a'; ctx.fillRect(-w * 0.35, y - 26, w * 0.7, 26);
          ctx.fillStyle = '#2f3a3a'; ctx.beginPath(); ctx.moveTo(-w * 0.75, y - 22); ctx.quadraticCurveTo(-w * 0.4, y - 30, 0, y - 40); ctx.quadraticCurveTo(w * 0.4, y - 30, w * 0.75, y - 22); ctx.lineTo(w * 0.5, y - 26); ctx.lineTo(-w * 0.5, y - 26); ctx.fill();
        }
        ctx.strokeStyle = '#d9a52a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -136); ctx.lineTo(0, -160); ctx.stroke();
        break;
      }
      case 'lantern': {
        ctx.fillStyle = '#8d8a82'; ctx.fillRect(-4, -26, 8, 26); ctx.fillRect(-10, -32, 20, 8);
        ctx.fillStyle = '#ffd98a'; ctx.fillRect(-6, -44, 12, 12); ctx.fillStyle = '#8d8a82';
        ctx.beginPath(); ctx.moveTo(-14, -44); ctx.lineTo(0, -54); ctx.lineTo(14, -44); ctx.fill();
        break;
      }
      case 'torii': {
        ctx.fillStyle = '#d0402e';
        ctx.fillRect(-36, -90, 8, 90); ctx.fillRect(28, -90, 8, 90); ctx.fillRect(-46, -72, 92, 7);
        ctx.fillStyle = '#2b2622'; ctx.beginPath(); ctx.moveTo(-56, -96); ctx.quadraticCurveTo(0, -88, 56, -96); ctx.lineTo(54, -104); ctx.quadraticCurveTo(0, -96, -54, -104); ctx.fill();
        ctx.fillStyle = '#d0402e'; ctx.fillRect(-50, -94, 100, 6);
        break;
      }
      case 'station': {
        ctx.fillStyle = '#e8742a'; ctx.fillRect(-50, -36, 100, 36);
        ctx.fillStyle = '#c45a1a'; ctx.fillRect(-50, -40, 100, 6);
        ctx.fillStyle = '#bfe6ff'; for (let i = 0; i < 4; i++) ctx.fillRect(-40 + i * 22, -28, 12, 10);
        ctx.strokeStyle = '#555'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(40, -40); ctx.lineTo(40, -80); ctx.stroke();
        ctx.fillStyle = '#aaa'; ctx.beginPath(); ctx.arc(40, -80, 8, Math.PI, 0); ctx.fill();
        break;
      }
      case 'flagpole': {
        ctx.fillStyle = '#5b4632'; ctx.fillRect(-2, -110, 4, 110);
        const wv = Math.sin(t * 5) * 3;
        ctx.fillStyle = ch.id === 'antarctica' ? '#2f6db3' : '#d23b2e';
        ctx.beginPath(); ctx.moveTo(2, -110); ctx.lineTo(40, -102 + wv); ctx.lineTo(2, -90); ctx.fill();
        break;
      }
    }
    ctx.restore();
  }

  function prayerLine(ctx, pr, sx, sy, z, t) {
    const cols = ['#2f6db3', '#f4f4f4', '#d23b2e', '#3a8a4a', '#e8b528'];
    const ax = pr.x, ay = pr.y + 60, bx = pr.x2, by = pr.y2 + 60;
    ctx.strokeStyle = '#5b4632'; ctx.lineWidth = Math.max(1, 2 * z);
    ctx.beginPath(); ctx.moveTo(sx(ax), sy(pr.y)); ctx.lineTo(sx(ax), sy(ay)); ctx.moveTo(sx(bx), sy(pr.y2)); ctx.lineTo(sx(bx), sy(by)); ctx.stroke();
    ctx.strokeStyle = 'rgba(80,60,40,0.8)'; ctx.lineWidth = Math.max(1, z);
    const sag = 30;
    const at = (u) => [ax + (bx - ax) * u, ay + (by - ay) * u - sag * 4 * u * (1 - u)];
    ctx.beginPath(); for (let i = 0; i <= 12; i++) { const [x, y] = at(i / 12); if (i) ctx.lineTo(sx(x), sy(y)); else ctx.moveTo(sx(x), sy(y)); } ctx.stroke();
    const n = Math.max(4, Math.floor(Math.abs(bx - ax) / 22));
    for (let i = 1; i < n; i++) {
      const [x, y] = at(i / n);
      const fl = Math.sin(t * 6 + i) * 3;
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath(); ctx.moveTo(sx(x - 6), sy(y)); ctx.lineTo(sx(x + 6), sy(y)); ctx.lineTo(sx(x + fl), sy(y - 16)); ctx.fill();
    }
  }

  /** Behind Jeremy: trees, props and animals. */
  function back(ctx, sx, sy, z, view, t) {
    const x0 = view.x - view.w * 0.75, x1 = view.x + view.w * 0.75;
    drawDetails(ctx, sx, sy, z, x0, x1, t);
    for (const tr of trees) if (tr.x > x0 && tr.x < x1) drawTree(ctx, tr, sx(tr.x), sy(tr.y - 4), z, t);
    for (const pr of props) {
      if ((pr.x2 ?? pr.x) < x0 - 200 || pr.x > x1 + 200) continue;
      if (pr.kind === 'prayerline') prayerLine(ctx, pr, sx, sy, z, t); else drawProp(ctx, pr, sx, sy, z, t);
    }
    for (const c of critters) {
      if (c.x < x0 || c.x > x1) continue;
      const y = c.flier ? c.y + Math.sin(c.t) * 20 : T.surfaceY(c.x);
      ctx.save();
      ctx.translate(sx(c.x), sy(y));
      ctx.scale(z * c.dir, z);
      drawCritter(ctx, c.kind, c.t, c.eat > 0);
      ctx.restore();
    }
  }

  /** The summit's animals (src/sim/animals.js), as they are now. */
  function beasts(ctx, sx, sy, z, A, t) {
    for (const a of A) {
      const run = a.state === 'charge' || a.state === 'trot';
      ctx.save();
      ctx.translate(sx(a.x), sy(a.p.y));
      ctx.scale(z * a.dir, z);
      if (a.state === 'growl') ctx.translate(Math.sin(t * 40) * 1.2, 0);
      if (a.act === 'milk') drawCritter(ctx, a.kind, a.state === 'walk' ? t * 1.2 : 0, a.state === 'graze', { leg: a.leg });
      else drawCritter(ctx, a.kind, run ? t * (a.state === 'charge' ? 3.5 : 2) : t * 0.3, a.state === 'feast' || (a.act === 'bump' && a.state === 'trot'));
      ctx.restore();
    }
  }

  /** In front: the birds that hit him. */
  function front(ctx, sx, sy, z, view, t) {
    for (const b of T.birds) {
      const p = birdAt(b, t);
      if (Math.abs(p.x - view.x) > view.w || Math.abs(p.y - view.y) > view.w) continue;
      ctx.save();
      ctx.translate(sx(p.x), sy(p.y));
      ctx.scale(z * b.size * (p.vx < 0 ? -1 : 1), z * b.size);
      ctx.rotate(Math.atan2(-p.vy, Math.abs(p.vx)) * 0.5);
      const flap = Math.sin(t * (b.kind === 'condor' ? 3 : 5) + b.phase);
      drawEagle(ctx, { flap: 0.15 + 0.85 * Math.max(0, flap) - 0.4 * Math.max(0, -flap), condor: b.kind === 'condor', beak: b.screech > 0 ? 1 : 0 });
      ctx.restore();
    }
  }

  // --- weather -------------------------------------------------------------------------
  const drops = [];
  function overlay(ctx, W, H, dt, view) {
    const k = weather.strength || 0;
    switch (weather.kind) {
      case 'rain': case 'snow': case 'blizzard': {
        const want = Math.round((weather.kind === 'blizzard' ? 420 : weather.kind === 'rain' ? 260 : 160) * k);
        while (drops.length < want) drops.push({ x: Math.random() * W, y: Math.random() * H, s: rand(0.5, 1), p: Math.random() * 10 });
        drops.length = Math.min(drops.length, want);
        const wind = weather.kind === 'blizzard' ? -900 : weather.kind === 'rain' ? -120 : -40;
        const fall = weather.kind === 'rain' ? 900 : weather.kind === 'blizzard' ? 260 : 90;
        ctx.save();
        if (weather.kind === 'rain') { ctx.strokeStyle = 'rgba(200,220,240,0.55)'; ctx.lineWidth = 1.2; ctx.beginPath(); }
        else ctx.fillStyle = 'rgba(255,255,255,0.9)';
        for (const d of drops) {
          d.p += dt;
          d.x += (wind * d.s + Math.sin(d.p * 2) * 20) * dt * (H / 720); d.y += fall * d.s * dt * (H / 720);
          if (d.y > H) { d.y -= H + 10; d.x = Math.random() * W; }
          if (d.x < -20) d.x += W + 40; else if (d.x > W + 20) d.x -= W + 40;
          if (weather.kind === 'rain') { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + wind * 0.012 * d.s, d.y + 14 * d.s); }
          else { ctx.beginPath(); ctx.arc(d.x, d.y, (weather.kind === 'blizzard' ? 1.6 : 2.2) * d.s * (H / 720) + 0.5, 0, TAU); ctx.fill(); }
        }
        if (weather.kind === 'rain') ctx.stroke();
        if (weather.kind === 'blizzard') { ctx.fillStyle = `rgba(235,242,250,${0.28 * k})`; ctx.fillRect(0, 0, W, H); }
        if (weather.kind === 'rain') { ctx.fillStyle = `rgba(40,55,70,${0.16 * k})`; ctx.fillRect(0, 0, W, H); }
        ctx.restore();
        break;
      }
      case 'heat': {
        const g = ctx.createLinearGradient(0, H * 0.4, 0, H);
        g.addColorStop(0, 'rgba(255,200,120,0)'); g.addColorStop(1, `rgba(255,190,110,${0.22 * k})`);
        ctx.fillStyle = g; ctx.fillRect(0, H * 0.4, W, H * 0.6);
        // shimmer
        const t = performance.now() / 1000;
        ctx.strokeStyle = `rgba(255,240,210,${0.12 * k})`; ctx.lineWidth = 2;
        for (let i = 0; i < 14; i++) {
          const y = H * (0.55 + i * 0.03);
          ctx.beginPath();
          for (let x = 0; x <= W; x += 24) { const yy = y + Math.sin(x * 0.02 + t * 3 + i) * 3; if (x) ctx.lineTo(x, yy); else ctx.moveTo(x, yy); }
          ctx.stroke();
        }
        break;
      }
      case 'mist': {
        const t = performance.now() / 1000;
        for (let i = 0; i < 4; i++) {
          const y = H * (0.45 + i * 0.13) + Math.sin(t * 0.3 + i) * 10;
          const g = ctx.createLinearGradient(0, y - H * 0.08, 0, y + H * 0.08);
          g.addColorStop(0, 'rgba(235,240,242,0)'); g.addColorStop(0.5, `rgba(235,240,242,${0.35 * k})`); g.addColorStop(1, 'rgba(235,240,242,0)');
          ctx.fillStyle = g; ctx.fillRect(0, y - H * 0.08, W, H * 0.16);
        }
        break;
      }
    }
  }

  return { far, back, front, beasts, overlay, stepCritters, grassAt, weather, critters };
}

