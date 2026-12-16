// Draws the rock in chunks: each is painted once, pixel by pixel from the terrain's field
// (rock strata, grass, snow, cave walls), cached as a canvas and drawn scaled. Two levels of
// detail: 1 pixel per unit close up, and a quarter of that for the wide views.
import { CELL } from '../sim/terrain.js';
import { noise1 } from '../sim/rng.js';

const LODS = [{ size: 256, scale: 1 }, { size: 1024, scale: 0.25 }];
const MAX_CHUNKS = 420;
const PLAIN = {
  rock: [156, 142, 124], rockAlt: [-14, -4, 14], deep: [92, 83, 74], cover: { top: [236, 242, 250], grass: [98, 150, 64], dirt: [118, 94, 68] },
  stone: { cell: [34, 28], tilt: 0.3, jitter: 0.9, relief: 0.5, crack: 0.5, vary: 0.1, alt: [130, 120, 108], band: 0.2 },
};

/** A quick integer hash into [0, 1). */
function ih(a, b, s) {
  let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(s, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** theme: the chapter's colours (see chapters.js). */
export function createTerrainRenderer(T, theme = PLAIN) {
  const DEEP = theme.deep, ROCK = theme.rock, ALT = theme.rockAlt, TOP = theme.cover.top, GRASS = theme.cover.grass, DIRT = theme.cover.dirt;
  // the stone: the rock broken into facets (a Voronoi pattern, stretched and leant over), each
  // face lit as a little plane, with cracks between them and bands of another colour
  const ST = { ...PLAIN.stone, ...(theme.stone || {}) };
  const CW = ST.cell[0], CH = ST.cell[1], ct = Math.cos(ST.tilt), stl = Math.sin(ST.tilt), JIT = ST.jitter;
  const ALTC = ST.alt;
  const cache = new Map();
  let frame = 0;
  const strataCol = new Map();
  const snowCol = new Map();

  function regionStats(x0, y0, size) {
    const i0 = Math.max(0, Math.floor((x0 - T.gx0) / CELL) - 1), i1 = Math.min(T.nx - 1, Math.ceil((x0 + size - T.gx0) / CELL) + 1);
    const j0 = Math.max(0, Math.floor((y0 - T.gy0) / CELL) - 1), j1 = Math.min(T.ny - 1, Math.ceil((y0 + size - T.gy0) / CELL) + 1);
    let mn = Infinity, mx = -Infinity, back = 0;
    if (y0 + size < T.gy0) return { mn: 999, mx: 999, back: 0 };
    if (y0 > T.gy1) return { mn: -999, mx: -999, back: 0 };
    for (let i = i0; i <= i1; i++) {
      for (let j = j0; j <= j1; j++) {
        const k = i * T.ny + j, v = T.f[k];
        if (v < mn) mn = v;
        if (v > mx) mx = v;
        back |= T.back[k] && v < 4 ? 1 : 0;
      }
    }
    return { mn, mx, back };
  }

  function paint(lod, cx, cy) {
    const { size, scale } = LODS[lod];
    const x0 = cx * size, y0 = cy * size;
    const st = regionStats(x0, y0, size);
    if (st.mx < -3 && !st.back) return 'empty';
    // (chunks deep inside the rock are painted too: the stone shows all the way through)
    const px = Math.round(size * scale) + 2; // a pixel of border each side, for seamless joins
    const cv = document.createElement('canvas');
    cv.width = cv.height = px;
    const c2 = cv.getContext('2d');
    const img = c2.createImageData(px, px);
    const d = img.data;
    const { f, back, nx: NX, ny: NY, gx0, gy0 } = T;
    const seed = T.seed;
    const span = T.top - T.base;
    const inv = 1 / scale;
    // per column: strata wobble, snowline, treeline
    const colN = new Float32Array(px), colSnow = new Float32Array(px), colTree = new Float32Array(px);
    for (let i = 0; i < px; i++) {
      const wx = x0 + (i - 0.5) * inv;
      colN[i] = noise1(wx / 260, seed + 31) * 60 + noise1(wx / 900, seed + 32) * 140;
      colSnow[i] = T.snowY(wx);
      colTree[i] = T.treeY(wx) + 250;
    }
    for (let j = 0; j < px; j++) {
      const wy = y0 + size - (j - 0.5) * inv;
      const gy = (wy - gy0) / CELL;
      const below = gy < 0, above = gy >= NY - 1;
      const jj = below || above ? 0 : gy | 0, v = gy - jj;
      const alt = (wy - T.base) / span;
      for (let i = 0; i < px; i++) {
        const wx = x0 + (i - 0.5) * inv;
        const o = (j * px + i) * 4;
        let fv, dfx = 0, dfy = -1, bk = 0;
        if (below) fv = 240;
        else if (above) fv = -240;
        else {
          const gx = (wx - gx0) / CELL;
          if (gx < 0 || gx >= NX - 1) fv = 240;
          else {
            const ii = gx | 0, u = gx - ii, k = ii * NY + jj;
            const a = f[k], b = f[k + 1], c = f[k + NY], e = f[k + NY + 1];
            fv = (a + (b - a) * v) * (1 - u) + (c + (e - c) * v) * u;
            dfx = (c - a) * (1 - v) + (e - b) * v;
            dfy = (b - a) * (1 - u) + (e - c) * u;
            bk = (back[k] + (back[k + 1] - back[k]) * v) * (1 - u) + (back[k + NY] + (back[k + NY + 1] - back[k + NY]) * v) * u > 0.4 ? 1 : 0;
          }
        }
        const alpha = Math.min(1, Math.max(0, fv * scale + 0.5));
        if (alpha <= 0 && !bk) { d[o + 3] = 0; continue; }
        // the outward normal (y up)
        const gl = Math.hypot(dfx, dfy) || 1;
        const nxo = -dfx / gl, nyo = -dfy / gl;
        const depth = Math.max(0, fv);
        const grain = (ih((wx * 0.7) | 0, (wy * 0.7) | 0, seed) - 0.5) * 0.07;
        // which facet: the nearest of the jittered points round about, and how near the next is
        const fu = (wx * ct + wy * stl) / CW, fvv = (-wx * stl + wy * ct) / CH;
        const row = Math.floor(fvv);
        const fuo = ST.bricks ? fu + (row & 1) * 0.5 : fu;
        const ci = Math.floor(fuo), cj = row;
        let d1 = 9, d2 = 9, kx = 0, ky = 0, px1 = 0, py1 = 0;
        for (let di = -1; di <= 1; di++) {
          for (let dj = -1; dj <= 1; dj++) {
            const ax = ci + di, ay = cj + dj;
            const ox = ax + 0.5 + (ih(ax, ay, seed + 7) - 0.5) * JIT, oy = ay + 0.5 + (ih(ax, ay, seed + 8) - 0.5) * JIT;
            const dx = fuo - ox, dy = fvv - oy, dd = dx * dx + dy * dy;
            if (dd < d1) { d2 = d1; d1 = dd; kx = ax; ky = ay; px1 = dx; py1 = dy; } else if (dd < d2) d2 = dd;
          }
        }
        const edge = Math.sqrt(d2) - Math.sqrt(d1);
        // the facet's face: a plane leaning its own way, catching the light from the upper left
        const fa = ih(kx, ky, seed + 9) * 6.283, fk = ih(kx, ky, seed + 10);
        const face = (Math.cos(fa) * px1 + Math.sin(fa) * py1) * ST.relief * 0.9 + (fk - 0.5) * ST.relief * 0.35;
        const crack = edge < 0.06 ? ST.crack * (1 - edge / 0.06) * 0.4 : 0;
        // bands of the other colour, following the stone's lean
        const bandN = Math.sin((fvv * CH + colN[i] * 0.6) * 0.045) * 0.5 + Math.sin((fvv * CH + colN[i]) * 0.013) * 0.5;
        let mixA = Math.max(0, Math.min(1, 0.5 + bandN * ST.band * 1.4 + (ih(kx, ky, seed + 11) - 0.5) * ST.band));
        if (ST.yellowBand && alt > 0.5 && alt < 0.62) mixA = 0; // Everest's Yellow Band, below its summit pyramid
        const yb = ST.yellowBand && alt > 0.5 && alt < 0.62;
        let r = ROCK[0] + alt * ALT[0], g = ROCK[1] + alt * ALT[1], bl = ROCK[2] + alt * ALT[2];
        if (yb) { r = 186; g = 160; bl = 104; }
        else { r += (ALTC[0] - r) * mixA * 0.6; g += (ALTC[1] - g) * mixA * 0.6; bl += (ALTC[2] - bl) * mixA * 0.6; }
        const cellVary = 1 + (ih(kx, ky, seed + 12) - 0.5) * ST.vary * 2;
        const light = depth < 14 ? 0.32 * (nxo * -0.45 + nyo * 0.89) * (1 - depth / 14) : 0;
        let sh = (0.9 + face + light + grain) * cellVary - crack;
        r = r * sh; g = g * sh; bl = bl * sh;
        if (ST.moss && (crack > 0.05 || nyo > 0.5) && depth < 30 && ih(kx, ky, seed + 13) < 0.45) { r = r * 0.55 + 40; g = g * 0.6 + 70; bl = bl * 0.5 + 20; }
        if (ST.gloss && face > ST.relief * 0.3) { const k = Math.min(1, (face - ST.relief * 0.3) * 4) * 0.35; r += (255 - r) * k; g += (255 - g) * k; bl += (255 - bl) * k; }
        const fade = Math.min(0.4, depth / 300);
        r += (DEEP[0] - r) * fade; g += (DEEP[1] - g) * fade; bl += (DEEP[2] - bl) * fade;
        // undersides and cave ceilings are darker
        if (nyo < -0.2 && depth < 12) { const k = 1 - 0.25 * (-nyo); r *= k; g *= k; bl *= k; }
        if (nyo > 0.6 && depth < 18) {
          if (wy > colSnow[i]) {
            const sd = 8 + 8 * nyo;
            if (depth < sd) { const s = 0.92 + 0.08 * nyo + grain * 0.4 - (depth / sd) * 0.06; r = TOP[0] * s; g = TOP[1] * s; bl = TOP[2] * s; }
          } else if (wy < colTree[i]) {
            if (depth < 6) { const s = 0.9 + grain + 0.1 * nyo; r = GRASS[0] * s; g = GRASS[1] * s; bl = GRASS[2] * s; }
            else if (depth < 15) { const s = 0.9 + grain; r = DIRT[0] * s; g = DIRT[1] * s; bl = DIRT[2] * s; }
          }
        }
        if (bk && alpha < 1) {
          // a cavern's back wall
          const cs = 0.75 + grain;
          const cr = 64 * cs, cg = 56 * cs, cb = 50 * cs;
          d[o] = cr + (r - cr) * alpha; d[o + 1] = cg + (g - cg) * alpha; d[o + 2] = cb + (bl - cb) * alpha; d[o + 3] = 255;
        } else {
          d[o] = r; d[o + 1] = g; d[o + 2] = bl; d[o + 3] = alpha * 255;
        }
      }
    }
    c2.putImageData(img, 0, 0);
    return cv;
  }

  function key(lod, cx, cy) { return lod * 1e8 + (cx + 1000) * 1e4 + (cy + 1000); }

  function get(lod, cx, cy, make) {
    const k = key(lod, cx, cy);
    let e = cache.get(k);
    if (e) { e.used = frame; return e.v; }
    if (!make) return undefined;
    e = { v: paint(lod, cx, cy), used: frame };
    cache.set(k, e);
    return e.v;
  }

  function evict() {
    if (cache.size <= MAX_CHUNKS) return;
    const list = [...cache.entries()].filter(([, e]) => e.used < frame - 2).sort((a, b) => a[1].used - b[1].used);
    for (let i = 0; i < list.length && cache.size > MAX_CHUNKS * 0.8; i++) cache.delete(list[i][0]);
  }

  /**
   * Draws the rock in view. view: { x, y, w, h } in world units (x, y the centre), z: pixels
   * per unit, W, H: the canvas size. budget: milliseconds to spend painting new chunks.
   */
  function draw(ctx, view, z, W, H, budget = 6) {
    frame++;
    const want = z >= 0.42 ? 0 : 1;
    const t0 = performance.now();
    const x0 = view.x - W / 2 / z, x1 = view.x + W / 2 / z;
    const y0 = view.y - H / 2 / z, y1 = view.y + H / 2 / z;
    const sx = (wx) => (wx - view.x) * z + W / 2;
    const sy = (wy) => (view.y - wy) * z + H / 2;
    const todo = [];
    const drawLod = (lod, filter) => {
      const { size } = LODS[lod];
      const ci0 = Math.floor(x0 / size), ci1 = Math.floor(x1 / size);
      const cj0 = Math.floor(y0 / size), cj1 = Math.floor(y1 / size);
      const missing = [];
      for (let ci = ci0; ci <= ci1; ci++) {
        for (let cj = cj0; cj <= cj1; cj++) {
          if (filter && !filter(ci, cj, size)) continue;
          let v = get(lod, ci, cj, lod === 1 && want === 1 && performance.now() - t0 < budget * 3);
          if (v === undefined) { missing.push([ci, cj]); continue; }
          blit(ctx, v, lod, ci, cj, sx, sy, z);
        }
      }
      return missing;
    };
    if (want === 1) {
      drawLod(1);
    } else {
      const missing = drawLod(0);
      // paint what's missing, nearest the centre first; draw the coarse chunk meanwhile
      missing.sort((a, b) => Math.hypot(a[0] * 256 + 128 - view.x, a[1] * 256 + 128 - view.y) - Math.hypot(b[0] * 256 + 128 - view.x, b[1] * 256 + 128 - view.y));
      const drawnCoarse = new Set();
      for (const [ci, cj] of missing) {
        if (performance.now() - t0 < budget) {
          const v = get(0, ci, cj, true);
          blit(ctx, v, 0, ci, cj, sx, sy, z);
        } else {
          const cci = Math.floor(ci / 4), ccj = Math.floor(cj / 4);
          const ck = cci * 1000 + ccj;
          if (drawnCoarse.has(ck)) continue;
          drawnCoarse.add(ck);
          const v = get(1, cci, ccj, true);
          ctx.save();
          ctx.beginPath();
          ctx.rect(sx(ci * 256) - 1, sy((cj + 1) * 256) - 1, 256 * z + 2, 256 * z + 2);
          for (const [di, dj] of missing) if (Math.floor(di / 4) === cci && Math.floor(dj / 4) === ccj) ctx.rect(sx(di * 256) - 1, sy((dj + 1) * 256) - 1, 256 * z + 2, 256 * z + 2);
          ctx.clip();
          blit(ctx, v, 1, cci, ccj, sx, sy, z);
          ctx.restore();
        }
      }
      todo.push(...missing);
    }
    // warm the chunks just ahead while there's time
    if (want === 0 && performance.now() - t0 < budget) {
      const m = 512;
      for (let ci = Math.floor((x0 - m) / 256); ci <= Math.floor((x1 + m) / 256) && performance.now() - t0 < budget; ci++) {
        for (let cj = Math.floor((y0 - m) / 256); cj <= Math.floor((y1 + m) / 256) && performance.now() - t0 < budget; cj++) get(0, ci, cj, true);
      }
    }
    evict();
  }

  function blit(ctx, v, lod, ci, cj, sx, sy, z) {
    if (v === 'empty') return;
    const { size, scale } = LODS[lod];
    const X0 = Math.floor(sx(ci * size)), X1 = Math.floor(sx((ci + 1) * size));
    const Y0 = Math.floor(sy((cj + 1) * size)), Y1 = Math.floor(sy(cj * size));
    if (v === 'deep') { ctx.fillStyle = `rgb(${DEEP[0]},${DEEP[1]},${DEEP[2]})`; ctx.fillRect(X0, Y0, X1 - X0 + 1, Y1 - Y0 + 1); return; }
    const px = Math.round(size * scale);
    ctx.drawImage(v, 1, 1, px, px, X0, Y0, X1 - X0 + 0.6, Y1 - Y0 + 0.6);
  }

  /** Paints every coarse chunk now (for the first wide view). */
  function warmCoarse(x0, x1) {
    for (let ci = Math.floor(x0 / 1024); ci <= Math.floor(x1 / 1024); ci++) {
      for (let cj = Math.floor(T.gy0 / 1024); cj <= Math.floor(T.gy1 / 1024); cj++) get(1, ci, cj, true);
    }
  }

  return { draw, warmCoarse };
}
