// A level's mountains. Jeremy starts on a summit; then come groups of tall ridge spikes
// (jump from top to top) with wide, low canyons between them (jump, then glide on the wind
// swirls down in them), and a final summit with the flag.
//
// The rock is a field on a grid (positive inside rock, roughly the distance to its surface),
// built from a height profile. World y points up; x runs from the start to the finish.
import { mulberry32, noise1, noise2 } from './rng.js';
import { makeBirds } from './hazards.js';

export const CELL = 8; // grid spacing
export const WALL = 'wall'; // groundAt's answer when the way is solid rock
const SPAN = 240; // the field is clamped to ±SPAN
const HM = 2; // heightmap spacing
const X0 = -1400; // where the heightmap and grid start (well behind the summit, so the camera never sees past it)

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/**
 * Builds a level. T: the TERRAIN parameters; L: the level's (levelParams(level)).
 */
export function generate(T, L) {
  const seed = (T.seed | 0) * 101 + ((L.id ?? L.level) | 0);
  const style = T.style || 'rock';
  const rnd = mulberry32(Math.imul(seed, 2654435761) ^ 0x9e3779b9);
  const R = (a, b) => a + (b - a) * rnd();
  // which spikes have broad tops: their own stream, so the rest of the level stays as it was
  const wideRnd = mulberry32(Math.imul(seed, 1597334677) ^ 0x51ed27);

  // --- the layout: tops to stand on, and canyons ---------------------------------------
  const platforms = []; // { x0, x1, y, kind: 'summit' | 'spike' | 'finish', group }
  const canyons = []; // { x0, x1, floor, left, right }
  let x = 0;
  let h = T.summit;
  platforms.push({ x0: x, x1: x + 520, y: h, kind: 'summit', group: 0 });
  x += 520;
  for (let c = 0; c < L.clusters; c++) {
    const base = h;
    let y = h;
    for (let s = 0; s < L.spikes; s++) {
      const gap = s === 0 && c > 0 ? 0 : L.gap * (1 + L.gapJitter * R(-1, 1));
      // some tops broad, some barely a foothold
      const wide = s > 0 && wideRnd() < (T.wideChance ?? 0);
      const w = Math.max(24, L.topWidth * (1 + L.widthVary * R(-1, 1))) * (wide ? T.wideTop ?? 1 : 1);
      // the tops wander up and down, never far from where the group began
      if (s > 0) y = clamp(y + R(-1, 1) * L.topVary, base - 1.5 * L.topVary, base + 1.5 * L.topVary);
      if (c === 0) y = Math.min(y, T.summit - 30); // nothing in the first group tops the summit
      x += gap;
      platforms.push({ x0: x, x1: x + w, y, kind: 'spike', group: c, steep: style === 'steps' ? R(0.95, 1.05) : T.wallSteep * R(0.75, 1.3) });
      x += w;
    }
    h = platforms[platforms.length - 1].y;
    if (c < L.clusters - 1) {
      const left = platforms[platforms.length - 1];
      const width = L.canyonWidth * R(0.85, 1.15);
      const rise = L.canyonRise + L.canyonRiseVary * R(-1, 1);
      const floor = Math.min(h, h + rise) - L.canyonDepth * R(0.9, 1.1);
      canyons.push({ x0: x, x1: x + width, floor, left, right: null });
      x += width;
      h = Math.max(floor + 600, h + rise);
    }
  }
  x += L.gap * R(0.9, 1.1);
  platforms.push({ x0: x, x1: x + 600, y: h + R(0, 0.5) * L.topVary, kind: 'finish', group: L.clusters });
  const length = x + 600;
  for (const cy of canyons) {
    cy.right = platforms.find((p) => p.x0 >= cy.x1 - 1);
    // a few rock towers on the floor, well below where the swirls blow
    cy.towers = [];
    const depth = Math.min(cy.left.y, cy.right.y) - cy.floor;
    const n = Math.floor(R(0, 3.5));
    for (let k = 0; k < n; k++) cy.towers.push({ x: cy.x0 + (cy.x1 - cy.x0) * R(0.25, 0.75), w: R(50, 130), h: depth * R(0.12, 0.3) });
  }

  // --- the height profile ---------------------------------------------------------------
  const top = Math.max(...platforms.map((p) => p.y));
  const bottom = Math.min(...canyons.map((c) => c.floor), ...platforms.map((p) => p.y - T.crevasse)) - 100;
  const NH = Math.ceil((length + 1200 - X0) / HM) + 1;
  const hm = new Float32Array(NH);
  const s1 = seed * 7 + 1, s2 = seed * 7 + 2, s3 = seed * 7 + 3;
  /** A wall falling from a top's edge (xe, he) to a floor hb, which it reaches at xb. */
  const wall = (xx, xe, he, xb, hb, steep = T.wallSteep) => he - (he - hb) * Math.pow(clamp((xx - xe) / (xb - xe), 0, 1), steep);
  let pi = 0;
  for (let i = 0; i < NH; i++) {
    const xx = X0 + i * HM;
    while (pi < platforms.length - 1 && xx >= platforms[pi + 1].x0) pi++;
    const p = platforms[pi], q = platforms[pi + 1];
    let hh, rocky = 1;
    if (xx < p.x0) hh = p.y + Math.min(500, (p.x0 - xx) * 3); // a wall behind the start
    else if (xx <= p.x1) {
      // a top: flat, rounding off at its rims
      const e = Math.min(xx - p.x0, p.x1 - xx);
      hh = p.y - (e < 8 ? (8 - e) * (8 - e) * 0.08 : 0) + (noise1(xx / 40, s3) - 0.5) * 2;
      rocky = 0;
    } else if (!q) hh = p.y + Math.min(500, (xx - p.x1) * 3); // and beyond the finish
    else {
      const cy = canyons.find((c) => c.left === p);
      if (cy) {
        // a canyon: jagged walls, stepped with ledges, down to a broken, rocky floor
        const wl = Math.min((cy.x1 - cy.x0) * 0.16, (p.y - cy.floor) / 5);
        const wr = Math.min((cy.x1 - cy.x0) * 0.16, (q.y - cy.floor) / 5);
        const ragged = (xx2, k) => {
          const terr = (noise1(xx2 / 90, s2 + 11) - 0.5) * 260 * k;
          const step = Math.floor((noise1(xx2 / 140, s2 + 12) * 5)) * 45 * k;
          return terr - step;
        };
        if (xx < cy.x0 + wl) { const k = Math.sin(Math.PI * clamp((xx - p.x1) / wl, 0, 1)); hh = wall(xx, p.x1, p.y, cy.x0 + wl, cy.floor, p.steep) + ragged(xx, k); }
        else if (xx > cy.x1 - wr) { const k = Math.sin(Math.PI * clamp((q.x0 - xx) / wr, 0, 1)); hh = wall(xx, q.x0, q.y, cy.x1 - wr, cy.floor, q.steep) + ragged(xx, k); }
        else {
          const fr = (xx - cy.x0 - wl) / Math.max(1, cy.x1 - cy.x0 - wl - wr);
          const edge = Math.min(1, fr * 6, (1 - fr) * 6); // the floor rises into the walls
          hh = cy.floor + (noise1(xx / 420, s1) - 0.5) * 220 + (noise1(xx / 110, s2 + 13) - 0.5) * 90 + (1 - edge) * 200;
          // rock towers standing up from the floor
          for (const tw of cy.towers) {
            const d = Math.abs(xx - tw.x) / tw.w;
            if (d < 1) hh = Math.max(hh, cy.floor + tw.h * (1 - Math.pow(d, 1.6)) + (noise1(xx / 17, s3 + 5) - 0.5) * 20);
          }
          rocky = 0.7;
        }
      } else {
        // a crevasse between spikes
        const mid = (p.x1 + q.x0) / 2;
        const half = (q.x0 - p.x1) / 2;
        const hb = Math.min(p.y, q.y) - Math.min(T.crevasse, half * 6);
        hh = xx < mid ? wall(xx, p.x1, p.y, mid, hb, p.steep) : wall(xx, q.x0, q.y, mid, hb, q.steep);
      }
    }
    if (rocky) hh += rocky * T.roughness * ((noise1(xx / 37, s1) - 0.5) * 22 + (noise1(xx / 13, s2) - 0.5) * 7);
    // pyramids and temples: their sides are steps
    if (style === 'steps' && rocky === 1) { const st = T.stepHeight || 26; hh = Math.floor(hh / st) * st; }
    hm[i] = hh;
  }
  const heightAt = (xx) => {
    const g = clamp((xx - X0) / HM, 0, NH - 1.001), i = g | 0, t = g - i;
    return hm[i] + (hm[i + 1] - hm[i]) * t;
  };
  const slopeAt = (xx) => (heightAt(xx + 3) - heightAt(xx - 3)) / 6;

  // --- wind swirls in the canyons ---------------------------------------------------------
  const gusts = [];
  for (const cy of canyons) {
    const w = cy.x1 - cy.x0;
    const n = Math.max(1, Math.ceil(w / L.swirlSpacing));
    const rim = Math.min(cy.left.y, cy.right.y);
    for (let i = 0; i < n; i++) {
      const r = L.swirlRadius * R(0.85, 1.15);
      const last = i === n - 1;
      // spread along the canyon; the last rises up the far wall, to lift him onto the far side
      let gx = last ? cy.x1 - r * L.swirlWall : cy.x0 + (w * (i + 0.6)) / n + R(-0.12, 0.12) * (w / n);
      let gy = last ? cy.right.y - r * 0.5 : rim - L.swirlDepth * R(0.75, 1.25);
      gy = Math.max(cy.floor + r * 0.9, gy);
      const a = ((90 - (last ? R(4, 12) : R(0, 20))) * Math.PI) / 180; // up, leaning towards the far side
      gusts.push({ x: gx, y: gy, r, h: r * L.swirlTall, strength: L.swirlStrength * R(0.92, 1.08), dx: Math.cos(a), dy: Math.sin(a), spin: rnd() < 0.5 ? 1 : -1 });
    }
  }
  /** The wind at (x, y): [wx, wy]. */
  const windAt = (xx, yy) => {
    let wx = 0, wy = 0;
    for (const g of gusts) {
      const dx = xx - g.x, dy = yy - g.y;
      const q2 = (dx * dx) / (g.r * g.r) + (dy * dy) / (g.h * g.h);
      if (q2 >= 1) continue;
      const k = (1 - q2) * (1 - q2) * g.strength;
      wx += g.dx * k; wy += g.dy * k;
    }
    return [wx, wy];
  };

  // --- the grid ----------------------------------------------------------------------
  const GX0 = X0, GY0 = bottom - 500;
  const GY1 = top + 1600;
  const nx = Math.ceil((length + 600 - GX0) / CELL) + 1;
  const ny = Math.ceil((GY1 - GY0) / CELL) + 1;
  const f = new Float32Array(nx * ny);
  const back = new Uint8Array(nx * ny); // no caverns in these mountains
  // crags: the steep rock bulges out and cuts in, in two dimensions (a heightmap can't), away
  // from the tops' lips so there's always a clean edge to land on and grab
  const crag = T.crag ?? 14, cs = T.cragScale ?? 46, [cx2, cy2] = T.cragStretch || [1, 1], s4 = seed * 7 + 4;
  let qi = 0;
  for (let i = 0; i < nx; i++) {
    const xx = GX0 + i * CELL;
    const hh = heightAt(xx), d = slopeAt(xx);
    const inv = 1 / Math.sqrt(1 + d * d);
    const col = i * ny;
    while (qi < platforms.length - 1 && xx > platforms[qi].x1 + 40) qi++;
    const q = platforms[qi], lip = xx > q.x0 - 40 && xx < q.x1 + 40 ? q.y : Infinity;
    const steep = Math.min(1, Math.max(0, (Math.abs(d) - 0.7) / 1.5));
    for (let j = 0; j < ny; j++) {
      const yy = GY0 + j * CELL;
      let v = (hh - yy) * inv;
      if (crag > 0 && steep > 0 && v > -crag * 2 && v < crag * 3) {
        const w = steep * Math.min(1, Math.max(0, (lip - 50 - yy) / 60));
        if (w > 0) {
          const n = noise2(xx / (cs * cx2), yy / (cs * cy2), s4) * 0.65 + noise2(xx / (cs * cx2 * 0.4), yy / (cs * cy2 * 0.4), s4 + 1) * 0.35;
          v += (n - 0.5) * 2 * crag * w;
        }
      }
      f[col + j] = v > SPAN ? SPAN : v < -SPAN ? -SPAN : v;
    }
  }

  // --- reading the field -------------------------------------------------------------
  const sample = (xx, yy) => {
    const gx = (xx - GX0) / CELL, gy = (yy - GY0) / CELL;
    if (gy < 0) return SPAN;
    if (gy >= ny - 1) return -SPAN;
    if (gx < 0 || gx >= nx - 1) return SPAN;
    const i = gx | 0, j = gy | 0, u = gx - i, v = gy - j, k = i * ny + j;
    const a = f[k], b = f[k + 1], c = f[k + ny], dd = f[k + ny + 1];
    return (a + (b - a) * v) * (1 - u) + (c + (dd - c) * v) * u;
  };
  /** The outward surface normal near (x, y): [nx, ny], pointing out of the rock. */
  const normalAt = (xx, yy) => {
    const gx = sample(xx + 4, yy) - sample(xx - 4, yy), gy = sample(xx, yy + 4) - sample(xx, yy - 4);
    const l = Math.hypot(gx, gy) || 1;
    return [-gx / l, -gy / l];
  };
  /** The first ground below yTop at x, down to yBot: its height, null if none, WALL if in rock. */
  const groundAt = (xx, yTop, yBot) => {
    let y = yTop, v = sample(xx, y);
    if (v >= 0) return WALL;
    let py = y;
    for (;;) {
      y -= Math.max(2, Math.min(-v * 0.7, 60));
      if (y < yBot) { v = sample(xx, yBot); if (v < 0) return null; y = yBot; break; }
      v = sample(xx, y);
      if (v >= 0) break;
      py = y;
    }
    let lo = y, hi = py;
    for (let i = 0; i < 8; i++) { const m = (lo + hi) / 2; if (sample(xx, m) >= 0) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };
  const surfaceY = (xx) => { const g = groundAt(xx, GY1 - 4, GY0 - 10); return typeof g === 'number' ? g : heightAt(xx); };
  /** The platform under (x, y), and how far x is from its nearer edge. */
  const platformAt = (xx, yy) => {
    for (const p of platforms) {
      if (xx >= p.x0 - 3 && xx <= p.x1 + 3 && yy > p.y - 30 && yy < p.y + 40) return { p, edge: Math.min(xx - p.x0, p.x1 - xx) };
    }
    return null;
  };
  /** The platform nearest (x, y) that he could scramble onto, within `reach` across and `climb` up. */
  const reachable = (xx, yy, reach, climb) => {
    let best = null, bd = Infinity;
    for (const p of platforms) {
      const dx = xx < p.x0 ? p.x0 - xx : xx > p.x1 ? xx - p.x1 : 0;
      const dy = p.y - yy;
      if (dx > reach || dy > climb || dy < -60) continue;
      const d = dx + Math.max(0, dy);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  };
  const span01 = top - bottom;
  const snowY = (xx) => bottom + span01 * T.snowline + (noise1(xx / 700, seed * 7 + 6) - 0.5) * 320;
  const treeY = (xx) => bottom + span01 * T.treeline + (noise1(xx / 600, seed * 7 + 8) - 0.5) * 260;

  // --- trees on the canyon floors -----------------------------------------------------------
  const trees = [];
  if (T.trees > 0) {
    for (const cy of canyons) {
      for (let xx = cy.x0; xx < cy.x1;) {
        xx += R(14, 60) / (0.15 + T.trees);
        if (noise1(xx / 700, seed * 7 + 9) < 0.62 - T.trees * 0.45) continue;
        const yy = surfaceY(xx);
        if (yy > treeY(xx) || Math.abs(slopeAt(xx)) > 0.6) continue;
        trees.push({ x: xx, y: yy, h: R(60, 150), w: R(0.32, 0.42), kind: rnd() < 0.8 ? 0 : 1, lean: 0 });
      }
    }
  }

  // birds patrolling the canyons
  const birds = makeBirds(canyons, T.hazards || {}, L.difficulty || 0, R);

  const profile = new Float32Array(Math.ceil(length / 40) + 1);
  for (let i = 0; i < profile.length; i++) profile[i] = heightAt(i * 40);
  const finish = platforms[platforms.length - 1];

  return {
    params: { ...T }, level: { ...L }, seed, L: length, base: bottom, top,
    gx0: GX0, gy0: GY0, gy1: GY1, nx, ny, f, back,
    sample, normalAt, groundAt, surfaceY, heightAt, slopeAt, platformAt, reachable, windAt, snowY, treeY,
    platforms, canyons, gusts, trees, profile, birds,
    start: { x: platforms[0].x1 - 140, y: platforms[0].y, platform: platforms[0] },
    finish, flagX: (finish.x0 + finish.x1) / 2 + 100, finishX: finish.x0 + 40,
  };
}
