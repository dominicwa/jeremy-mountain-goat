// Jeremy's body: a ragdoll of points and sticks that his simulated self pulls into poses.
// Alive, each point is drawn towards where the pose wants it (a quadruped walk on the ground,
// legs reaching fore and aft in a glide, folded up when he curls), so he lags, jiggles and
// sags under a hard landing. Tumbling, the pull is weak and his legs flail and bang off the
// rock. Dead, nothing holds him together but the sticks, and those break.
//
// None of this changes the game: the simulation (src/sim/goat.js) decides where he is and
// what happens to him. So it may use Math.random.
import { FUR, FUR_SHADE, OUTLINE, LEG_COLOUR, HORN, fluff } from './art.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rand = (a, b) => a + (b - a) * Math.random();

// His spine, in his own frame (x forward, y up, the body's centre at 0, 0): [x, y, radius]
const SPINE = {
  tail: [-22, 6, 2.5], hip: [-12, 2, 9], mid: [-1, 0, 10], shoulder: [10, 3, 9],
  neck: [17, 8, 5], head: [23, 12, 4.5], muzzle: [30, 9, 2.5],
};
const UPPER = 14; // shoulder or hip to knee
const LOWER = 13; // knee to hoof
// Legs, in the order they're drawn: the far pair behind his body, then the near pair.
// `off` is each leg's place in a walk (hind, fore, other hind, other fore).
const LEGS = [
  { id: 'bf', front: false, far: true, off: 0.5 },
  { id: 'ff', front: true, far: true, off: 0.75 },
  { id: 'bn', front: false, far: false, off: 0 },
  { id: 'fn', front: true, far: false, off: 0.25 },
];
const GUT = 12; // links of intestine, inside him until he bursts

/** Two-bone IK: the knee for a leg from (hx, hy) to a hoof at (fx, fy). bend +1 bends forward. */
function ik(hx, hy, fx, fy, bend) {
  let dx = fx - hx, dy = fy - hy;
  let d = Math.hypot(dx, dy);
  const maxd = UPPER + LOWER - 0.3;
  if (d > maxd) { dx *= maxd / d; dy *= maxd / d; d = maxd; fx = hx + dx; fy = hy + dy; }
  const base = Math.atan2(dy, dx);
  const al = Math.acos(clamp((UPPER * UPPER + d * d - LOWER * LOWER) / (2 * UPPER * d || 1), -1, 1));
  const ang = base + bend * al;
  return [hx + Math.cos(ang) * UPPER, hy + Math.sin(ang) * UPPER, fx, fy];
}

// where poop sticks in his wool, along from his hip and up from his back: [along, up, size]
const POOP_SPOTS = [[-9, -2, 2.6], [-6, -6, 2.2], [-11, 3, 2], [-4, -1, 1.8], [-8, -8, 2.4], [-12, -4, 1.7], [-3, -7, 2], [-10, 6, 1.6], [-6, 2, 2.3], [-1, -4, 1.6]];

export function createBody(T, fx) {
  const pts = {};
  const sticks = [];
  let dead = false, facing = 1, crushed = 0, burst = false, eyes = 2, horns = 2, t = 0;
  const stumps = []; // { p, other }: where something broke off
  let onEvent = () => {};

  const pt = (name, r) => (pts[name] = { name, x: 0, y: 0, px: 0, py: 0, r, tx: 0, ty: 0, k: 0, bleed: 0, free: false });
  for (const [n, [, , r]] of Object.entries(SPINE)) pt(n, r);
  for (const L of LEGS) { pt(L.id + 'k', 3); pt(L.id + 'h', 2); }
  for (let i = 0; i < GUT; i++) pt('gut' + i, 2);
  const stick = (a, b, kind, len) => sticks.push({ a: pts[a], b: pts[b], kind, len, on: true });

  /** Where every point wants to be for g, in his own frame: { name: [x, y] }. */
  let graze = 0;
  function pose(g) {
    const P = {};
    const tuck = Math.max(0, -g.s), str = Math.max(0, g.s);
    for (const [n, [x, y]] of Object.entries(SPINE)) P[n] = [x, y];
    const air = g.state === 'air' || g.state === 'chute' || g.state === 'rocket' || (g.state === 'rescue' && g.hung), hanging = g.state === 'hang';
    const G = g.state === 'golf' && g.golf, flail = G && G.phase !== 'swing' && G.phase !== 'screech', skid = G && G.phase === 'screech';
    const ground = !air && !hanging && g.state !== 'tumble' && !flail;
    // world to his frame, for hooves placed on the rock
    const c = Math.cos(g.th), s = Math.sin(g.th);
    const local = (wx, wy) => { const dx = wx - g.cx, dy = wy - g.cy; return [c * dx + s * dy, (-s * dx + c * dy) * g.facing]; };
    // the spine: stretched out long and low in a glide, curled into a ball tucked up
    if (air || g.state === 'tumble') {
      P.head = [23 + 8 * str - 6 * tuck, 12 - 3 * str - 9 * tuck];
      P.muzzle = [30 + 9 * str - 4 * tuck, 9 - 4 * str - 13 * tuck];
      P.neck = [17 + 4 * str - 2 * tuck, 8 - 1 * str - 3 * tuck];
      P.tail = [-22 - 3 * str + 5 * tuck, 6 + 1 * str - 6 * tuck];
      P.hip[1] -= 2 * tuck; P.shoulder[1] -= 1 * tuck;
    }
    if (hanging) { P.head = [24, 10]; P.muzzle = [31, 6]; P.tail = [-22, 2 + 4 * Math.sin(g.time * 15)]; }
    if (ground && g.charging) { P.head[1] -= 3 * g.charge; P.muzzle[1] -= 4 * g.charge; }
    if (ground && graze > 0) {
      // head down in the grass, chewing
      const k = graze, chew = Math.sin(g.time * 14) * 1.5 * k;
      P.neck = [17 + 2 * k, 8 - 5 * k]; P.head = [23 + 4 * k, 12 - 15 * k]; P.muzzle = [29 + 2 * k, 9 - 21 * k + chew];
      P.tail = [-22, 8 + 2 * Math.sin(g.time * 3)];
    }
    const busking = ground && (g.state === 'busk' || g.state === 'drink');
    if (busking) {
      // up on his hind legs: his head stays level while his body points up
      P.neck = [18, 2]; P.head = [22, -3]; P.muzzle = [27, -9 + Math.sin(g.time * 8) * 1]; P.tail = [-22, 2 + 3 * Math.sin(g.time * 6)];
    }
    if (skid) { P.head = [P.head[0] - 4, P.head[1] + 4]; P.muzzle = [P.muzzle[0] - 3, P.muzzle[1] + 6]; P.hip[1] -= 3; }
    if (flail && G.phase === 'fly') { P.head = [23, 14 + Math.sin(g.time * 30) * 2]; P.muzzle = [30, 16 + Math.sin(g.time * 30) * 2]; }
    // the rainbow coat: he swaggers when he walks, head bobbing, hips rolling, tail wagging
    const swag = ground && g.rainbow && g.state === 'walk' ? 1 : 0;
    if (swag) {
      const b = Math.sin(g.phase * TAU * 2), r = Math.sin(g.phase * TAU);
      P.head = [P.head[0] + 2 * r, P.head[1] + 3 + 2.5 * b]; P.muzzle = [P.muzzle[0] + 2 * r, P.muzzle[1] + 4 + 2.5 * b];
      P.neck[1] += 2; P.hip[1] += 2.2 * r; P.shoulder[1] -= 1.6 * r;
      P.tail = [-22, 9 + 4 * Math.sin(g.time * 14)];
    }
    if (ground && g.state === 'wobble') { const w = Math.sin(g.time * 19); P.head = [23 + 2 * w, 13 + 2 * w]; P.tail = [-22, 9 + 3 * w]; }
    // the legs
    const hd = ground ? Math.hypot(g.cx - g.x, g.cy - g.y) : 23;
    const speed = ground ? Math.abs(g.vs) : 0;
    for (const L of LEGS) {
      const [rx, ry] = L.front ? P.shoulder : P.hip;
      const far = L.far ? 5 : 0;
      let hx, hy;
      if (busking) {
        if (L.front) { hx = L.far ? 18 : 14; hy = L.far ? -2 : -8 + Math.sin(g.time * 16) * 2; } // strumming
        else {
          // clop, clop
          const beat = Math.floor(g.buskT * 4), lift = beat % 2 === (L.far ? 0 : 1) ? Math.max(0, Math.sin((g.buskT * 4 % 1) * Math.PI)) * 5 : 0;
          [hx, hy] = local(g.x - g.facing * (L.far ? 2 : 8), g.y + lift);
        }
      } else if (ground) {
        const base = (L.front ? 12 : -13) + far;
        const stride = speed > 3 ? Math.min(13, 3 + speed * 0.12) : 0;
        const p = (g.phase + L.off) % 1, duty = 0.65;
        if (p < duty) { hx = base + stride * (0.5 - p / duty); hy = -hd; }
        else { const u = (p - duty) / (1 - duty); hx = base + stride * (u - 0.5); hy = -hd + Math.min(7, 2 + speed * 0.06) * (1 + 0.9 * swag) * Math.sin(Math.PI * u); }
        if (skid) { hx = base + (L.front ? 9 : 4) + Math.sin(g.time * 40 + LEGS.indexOf(L)) * 1; hy = -hd + (L.front ? 2 : 0); }
        if (g.state === 'wobble' && L.front === (g.edgeDir === g.facing)) {
          const a = g.time * (L.far ? 17 : 21);
          hx = base + (L.front ? 6 : -6) + Math.cos(a) * 5; hy = -hd + 7 + Math.sin(a) * 5;
        }
      } else if (hanging) {
        // front hooves hooked over the lip, hind legs scrabbling at the rock
        if (L.front) [hx, hy] = local(g.x + g.facing * (L.far ? 6 : 2), g.y + 1);
        else {
          const a = g.time * (L.far ? 23 : 19) + (L.far ? 2 : 0);
          [hx, hy] = local(g.x - g.facing * (5 - Math.cos(a) * 3), g.cy - 16 + Math.sin(a) * 7);
        }
      } else if (air) {
        const at = g.air ? g.air.t : 1;
        // neutral: hanging; stretched: reaching out fore and aft, all four in line; tucked: folded under
        let nx = L.front ? 15 : -16, ny = -16;
        if (at < 0.15 && !L.front) { nx = -25; ny = -15; }
        const sx = L.front ? 32 : -35, sy = -3;
        const kx = L.front ? 7 : -7, ky = -8;
        hx = nx + (sx - nx) * str + (kx - nx) * tuck + far;
        hy = ny + (sy - ny) * str + (ky - ny) * tuck - (L.far ? 1.5 : 0);
      } else {
        const a = g.time * (flail && G.phase === 'fly' ? 38 : 15) + LEGS.indexOf(L) * 1.9;
        hx = (L.front ? 12 : -12) + Math.cos(a) * 7 * (1 - tuck) + far;
        hy = -14 + 6 * tuck + Math.sin(a) * 6 * (1 - tuck);
      }
      const [kx, ky] = ik(rx, ry, hx, hy, L.front ? 1 : -1);
      P[L.id + 'k'] = [kx, ky];
      P[L.id + 'h'] = [hx, hy];
    }
    return P;
  }

  /** Moves the pose into the world: where g is, turned and flipped as he is, squashed. */
  function place(g, P, cb) {
    const c = Math.cos(g.th), s = Math.sin(g.th), f = g.facing;
    const q = g.squash || 0;
    const kx = 1 + 0.1 * q, ky = 1 - 0.2 * q;
    for (const n in P) {
      const lx = P[n][0] * kx, ly = P[n][1] * ky;
      cb(pts[n], g.cx + c * lx - s * ly * f, g.cy + s * lx + c * ly * f);
    }
  }

  // rest lengths from the standing pose
  {
    const P = pose({ state: 'stand', s: 0, x: 0, y: -23, cx: 0, cy: 0, vs: 0, phase: 0, time: 0, th: 0, facing: 1, charging: false });
    const L = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]);
    const sp = (a, b, kind) => stick(a, b, kind, L(a, b));
    sp('tail', 'hip', 'tail'); sp('hip', 'mid', 'spine'); sp('mid', 'shoulder', 'spine'); sp('shoulder', 'neck', 'neck');
    sp('neck', 'head', 'head'); sp('head', 'muzzle', 'skull'); sp('hip', 'shoulder', 'spine'); sp('mid', 'neck', 'neck');
    sp('shoulder', 'head', 'head');
    for (const Lg of LEGS) {
      stick(Lg.front ? 'shoulder' : 'hip', Lg.id + 'k', 'upper', UPPER);
      stick(Lg.id + 'k', Lg.id + 'h', 'lower', LOWER);
    }
    stick('mid', 'gut0', 'gutroot', 3);
    for (let i = 1; i < GUT; i++) stick('gut' + (i - 1), 'gut' + i, 'gut', 5);
  }

  /** Snaps every point to where g's pose wants it, at rest. */
  function reset(g) {
    dead = false; crushed = 0; burst = false; eyes = 2; horns = 2; t = 0;
    stumps.length = 0;
    for (const s of sticks) s.on = true;
    facing = g.facing;
    place(g, pose(g), (p, x, y) => { p.x = p.px = x; p.y = p.py = y; p.bleed = 0; p.free = false; });
    for (let i = 0; i < GUT; i++) { const p = pts['gut' + i]; p.x = p.px = pts.mid.x; p.y = p.py = pts.mid.y; }
  }

  // how hard each point is pulled to its pose (per tick), by what he's doing
  function stiffness(g, name) {
    if (dead) return 0;
    const leg = name.length === 3 && (name[2] === 'k' || name[2] === 'h');
    if (g.state === 'tumble') {
      const tuck = Math.max(0, -g.s);
      return leg ? 0.05 + 0.15 * tuck : name === 'tail' ? 0.04 : name === 'head' || name === 'muzzle' ? 0.12 : 0.3;
    }
    if (name === 'tail') return 0.12;
    if (name === 'head' || name === 'muzzle') return 0.22;
    return leg ? 0.4 : 0.35;
  }

  // the frog tongue (the tadpoles): a floppy rope hanging out of his mouth, its own physics
  const tongue = Array.from({ length: 11 }, () => ({ x: 0, y: 0, px: 0, py: 0 }));
  let tongueOn = false;
  const TONGUE_LINK = 4.2;
  function stepTongue(dt, G) {
    const m = pts.muzzle, hd = pts.head;
    const dx = m.x - hd.x, dy = m.y - hd.y, d = Math.hypot(dx, dy) || 1;
    const ax = m.x + (dx / d) * 2, ay = m.y + (dy / d) * 2 - 2;
    if (!tongueOn || Math.hypot(tongue[0].x - ax, tongue[0].y - ay) > 60) {
      tongue.forEach((p, i) => { p.x = p.px = ax + (dx / d) * i * 2; p.y = p.py = ay - i * 3; });
      tongueOn = true;
    }
    tongue[0].x = tongue[0].px = ax; tongue[0].y = tongue[0].py = ay;
    for (let i = 1; i < tongue.length; i++) {
      const p = tongue[i];
      const vx = (p.x - p.px) * 0.97, vy = (p.y - p.py) * 0.97;
      p.px = p.x; p.py = p.y;
      p.x += vx + Math.sin(t * 9 + i) * 0.04; p.y += vy - G * 0.5 * dt * dt;
    }
    for (let it = 0; it < 5; it++) {
      for (let i = 1; i < tongue.length; i++) {
        const a = tongue[i - 1], b = tongue[i];
        const ex = b.x - a.x, ey = b.y - a.y, e = Math.hypot(ex, ey) || 0.001;
        const k = (e - TONGUE_LINK) / e;
        if (i === 1) { b.x -= ex * k; b.y -= ey * k; } else { a.x += ex * k * 0.5; a.y += ey * k * 0.5; b.x -= ex * k * 0.5; b.y -= ey * k * 0.5; }
      }
    }
  }
  function drawTongue(ctx, sx, sy, z) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [col, w] of [[OUTLINE, 4.6], ['#ff6f91', 3.2], ['#ff9ab0', 1]]) {
      ctx.strokeStyle = col; ctx.lineWidth = w * z;
      ctx.beginPath(); ctx.moveTo(sx(tongue[0].x), sy(tongue[0].y));
      for (let i = 1; i < tongue.length; i++) ctx.lineTo(sx(tongue[i].x), sy(tongue[i].y));
      ctx.stroke();
    }
    const e = tongue[tongue.length - 1];
    ctx.fillStyle = '#ff6f91'; ctx.beginPath(); ctx.arc(sx(e.x), sy(e.y), 2.4 * z, 0, TAU); ctx.fill();
  }

  /** One tick. g: the simulated Jeremy (ignored once dead). */
  function step(dt, G, g) {
    t += dt;
    if (g && g.frog && !dead) stepTongue(dt, G); else tongueOn = false;
    const all = Object.values(pts);
    const ragdoll = dead || g.state === 'tumble';
    if (!dead) {
      facing = g.facing;
      place(g, pose(g), (p, x, y) => { p.tx = x; p.ty = y; });
      // he's been put somewhere else in a blink (back to a ledge, the ladder, a rescue): go
      // with him, rather than stretch his legs across the screen to get there
      if (Math.hypot(pts.mid.tx - pts.mid.x, pts.mid.ty - pts.mid.y) > 60) { reset(g); return; }
      for (const p of all) p.k = p.name.startsWith('gut') ? 0 : stiffness(g, p.name);
    }
    for (const p of all) {
      if (!burst && p.name.startsWith('gut')) { p.x = p.px = pts.mid.x; p.y = p.py = pts.mid.y; continue; }
      const damp = ragdoll ? 0.995 : 0.97;
      const vx = (p.x - p.px) * damp, vy = (p.y - p.py) * damp;
      p.px = p.x; p.py = p.y;
      p.x += vx; p.y += vy - G * dt * dt;
      if (p.k > 0) { p.x += (p.tx - p.x) * p.k; p.y += (p.ty - p.y) * p.k; }
      if (p.bleed > 0) {
        p.bleed -= dt;
        // spurting in pulses, like a heart still going
        const pulse = Math.sin(t * 13) > 0.3;
        if (pulse && Math.random() < 0.9 * goreK()) {
          const o = p.stumpOf;
          let dx = 0, dy = 1;
          if (o) { dx = p.x - o.x; dy = p.y - o.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; }
          const sp = rand(120, 340) * Math.min(1, p.bleed / 2 + 0.3);
          fx.blood(p.x, p.y, 1 + (Math.random() < 0.5 ? 1 : 0), 40, vx / dt * 0.5 + dx * sp, vy / dt * 0.5 + dy * sp);
        }
      }
    }
    if (ragdoll) {
      for (let it = 0; it < 4; it++) {
        for (const s of sticks) {
          if (!s.on) continue;
          if (!burst && s.kind.startsWith('gut')) continue;
          const dx = s.b.x - s.a.x, dy = s.b.y - s.a.y;
          const d = Math.hypot(dx, dy) || 0.001;
          const k = ((d - s.len) / d) * 0.5;
          s.a.x += dx * k; s.a.y += dy * k; s.b.x -= dx * k; s.b.y -= dy * k;
        }
        collide(all, dt, it === 0);
      }
    }
    // a pool spreading under him once he's still
    if (dead && t > 1) {
      const m = pts.mid;
      if (Math.hypot(m.x - m.px, m.y - m.py) < 0.2 && Math.random() < dt * 2 && T.sample(m.x, m.y - m.r - 3) >= 0) fx.pool(m.x, m.y - m.r, 10 + 14 * goreK());
    }
  }

  function collide(all, dt, hits) {
    for (const p of all) {
      if (!burst && p.name.startsWith('gut')) continue;
      const fv = T.sample(p.x, p.y);
      if (fv <= -p.r) continue;
      const [nx, ny] = T.normalAt(p.x, p.y);
      const pen = fv + p.r;
      p.x += nx * pen; p.y += ny * pen;
      if (!hits) continue;
      const vx = (p.x - p.px) / dt, vy = (p.y - p.py) / dt;
      const vn = -(vx * nx + vy * ny);
      if (dead && vn > 260 && p.r > 3) hit(p, vn, nx, ny);
      else if (vn > 140 && p.r > 3) onEvent({ type: 'flop', impact: vn });
      if (vn > 200) fx.blood(p.x - nx * p.r, p.y - ny * p.r, dead ? 3 : 1, 80 + vn * 0.1);
      const tx = ny, ty = -nx;
      const vt = vx * tx + vy * ty;
      p.px = p.x - (tx * vt * 0.8 + nx * Math.max(0, vn) * 0.15) * dt;
      p.py = p.y - (ty * vt * 0.8 + ny * Math.max(0, vn) * 0.15) * dt;
    }
  }

  const goreK = () => fx.gore();

  // --- breaking him -------------------------------------------------------------------
  function snap(kinds) {
    const cands = sticks.filter((s) => s.on && kinds.includes(s.kind));
    if (!cands.length) return null;
    const s = cands[Math.floor(Math.random() * cands.length)];
    s.on = false;
    // a head comes off whole: every stick holding it goes
    if (s.kind === 'head') for (const o of sticks) if (o.kind === 'head') o.on = false;
    // the piece that comes away bleeds from its end, and so does the stump
    for (const [p, o] of [[s.a, s.b], [s.b, s.a]]) { p.bleed = 3 + 3 * goreK(); p.stumpOf = o; }
    stumps.push({ p: s.a, other: s.b }, { p: s.b, other: s.a });
    // the bit that flies gets a kick
    const kick = rand(150, 350);
    s.b.px -= rand(-1, 1) * kick / 120; s.b.py -= rand(0.2, 1) * kick / 120;
    fx.blood(s.a.x, s.a.y, Math.round(25 * goreK()), 260);
    return s;
  }

  function organ(kind, from, speed) {
    const a = rand(0, TAU);
    const vx = (from.x - from.px) * 120, vy = (from.y - from.py) * 120;
    fx.organ(kind, from.x + rand(-4, 4), from.y + rand(-4, 4), vx * 0.3 + Math.cos(a) * speed * rand(0.4, 1), vy * 0.3 + Math.abs(Math.sin(a)) * speed * rand(0.5, 1.3));
  }

  /** A hard knock at p: blood, breaks and bits flying out, by how hard it was. */
  function hit(p, impact, nx = 0, ny = 1) {
    const k = goreK();
    if (k <= 0) return;
    fx.blood(p.x, p.y, Math.min(90, Math.round((10 + impact / 25) * k)), Math.min(650, 100 + impact * 0.35), nx * 120, ny * 120);
    fx.stain(p.x - nx * p.r, p.y - ny * p.r, Math.min(34, 6 + impact / 45), nx, ny);
    if (impact > 420) onEvent({ type: 'crunch', impact });
    const r = () => Math.random() / Math.max(0.3, k);
    if (impact > 600 && r() < 0.7) if (snap(['lower'])) onEvent({ type: 'snap', impact, x: p.x, y: p.y });
    if (impact > 750 && r() < 0.5) if (snap(['upper'])) onEvent({ type: 'snap', impact, x: p.x, y: p.y });
    if (impact > 900 && r() < 0.4) if (snap(['tail'])) onEvent({ type: 'snap', impact, x: p.x, y: p.y });
    if (impact > 1100 && r() < 0.35) if (snap(['head'])) onEvent({ type: 'snap', impact, x: p.x, y: p.y });
    if (impact > 800 && eyes > 0 && r() < 0.6) { eyes--; organ('eye', pts.head, 380); onEvent({ type: 'eye' }); }
    if (impact > 950 && horns > 0 && r() < 0.4) { horns--; organ('horn', pts.head, 300); }
    if (impact > 1000 && !burst && r() < 0.8) burstOpen(impact);
    if (impact > 1300) crushed = Math.min(1, crushed + 0.4);
  }

  function burstOpen(impact) {
    burst = true;
    const m = pts.mid;
    for (let i = 0; i < GUT; i++) {
      const p = pts['gut' + i];
      p.x = m.x + rand(-3, 3); p.y = m.y + rand(-3, 3);
      const a = rand(0, TAU), sp = rand(100, 300) / 120;
      p.px = p.x - Math.cos(a) * sp * (i / GUT); p.py = p.y - Math.abs(Math.sin(a)) * sp * (i / GUT);
    }
    pts.mid.bleed = 6; pts.mid.stumpOf = pts.hip;
    const s = Math.min(600, 200 + impact * 0.25);
    organ('heart', m, s); organ('lung', m, s); organ('lung', m, s); organ('liver', m, s * 0.8);
    if (goreK() > 0.5) organ('ribs', pts.shoulder, s * 0.7);
    if (goreK() > 1.2) { organ('kidney', m, s); organ('kidney', m, s); }
    fx.blood(m.x, m.y, Math.round(80 * goreK()), 420);
    onEvent({ type: 'burst', impact, x: m.x, y: m.y });
  }

  /** He's dead: nothing holds him together now. A blow of `impact` finishes the job. */
  function kill(impact) {
    if (dead) return;
    dead = true;
    for (const p of Object.values(pts)) p.k = 0;
    if (impact > 0) hit(pts.mid, impact, 0, 1);
  }

  /** A shove to his whole body (a landing's sag, a knock). */
  function jolt(vx, vy) {
    for (const p of Object.values(pts)) {
      const w = p.name.endsWith('h') && p.name.length === 3 ? 0.2 : p.name === 'head' || p.name === 'tail' ? 1.6 : 1;
      p.px -= (vx * w) / 120; p.py -= (vy * w) / 120;
    }
  }

  // --- drawing -----------------------------------------------------------------------
  function draw(ctx, sx, sy, z, g) {
    const P = pts;
    const X = (p) => sx(p.x), Y = (p) => sy(p.y);
    const f = facing;
    const lw = 1.5; // outline, in pixels
    const legOn = (L) => sticks.find((s) => s.b === P[L.id + 'k']);
    const shinOn = (L) => sticks.find((s) => s.b === P[L.id + 'h']);
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    // body frame: along the spine, and up from it
    const bx = P.shoulder.x - P.hip.x, by = P.shoulder.y - P.hip.y;
    const bl = Math.hypot(bx, by) || 1;
    const ux = (-by / bl) * f, uy = (bx / bl) * f; // world up for his back
    const spineA = Math.atan2(by, bx);

    const leg = (L, pass) => {
      const root = L.front ? P.shoulder : P.hip, k = P[L.id + 'k'], hf = P[L.id + 'h'];
      const upOn = legOn(L).on, loOn = shinOn(L).on;
      const shade = L.far;
      const rx = root.x - ux * 3, ry = root.y - uy * 3;
      // a broken-off piece is drawn a short way from its break, not stretched to the other side
      const toward = (a, b, len) => { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; return { x: a.x + (dx / d) * Math.min(d, len), y: a.y + (dy / d) * Math.min(d, len) }; };
      const kTop = upOn ? { x: rx, y: ry } : toward(k, { x: rx, y: ry }, 7);
      const shinTop = loOn ? k : toward(hf, k, 9);
      const kneeEnd = loOn ? hf : toward(k, hf, 4);
      const mx = shinTop.x + (hf.x - shinTop.x) * 0.42, my = shinTop.y + (hf.y - shinTop.y) * 0.42;
      const line = (ax, ay, bx2, by2, w) => { ctx.lineWidth = w * z; ctx.beginPath(); ctx.moveTo(sx(ax), sy(ay)); ctx.lineTo(sx(bx2), sy(by2)); ctx.stroke(); };
      if (pass === 0) {
        ctx.strokeStyle = OUTLINE;
        line(shinTop.x, shinTop.y, hf.x, hf.y, 2.6 + lw * 2 / z);
        if (!loOn) line(k.x, k.y, kneeEnd.x, kneeEnd.y, 2.6 + lw * 2 / z);
        line(kTop.x, kTop.y, k.x, k.y, 7.5 + lw * 2 / z);
        if (loOn) line(k.x, k.y, mx, my, 5 + lw * 2 / z);
        return;
      }
      // frog legs (the tadpoles): green, fat in the thigh, webbed feet
      const frog = g && g.frog && !L.front;
      ctx.strokeStyle = frog ? (shade ? '#4a8a32' : '#6cc04a') : shade ? '#9d9383' : LEG_COLOUR;
      line(shinTop.x, shinTop.y, hf.x, hf.y, frog ? 3.6 : 2.6);
      if (!loOn) line(k.x, k.y, kneeEnd.x, kneeEnd.y, 2.6);
      // the hoof
      const a = Math.atan2(sy(hf.y) - sy(shinTop.y), sx(hf.x) - sx(shinTop.x));
      ctx.save(); ctx.translate(sx(hf.x), sy(hf.y)); ctx.rotate(a); ctx.scale(z, z);
      if (frog) {
        // a webbed foot, toes spread
        ctx.fillStyle = shade ? '#3f7a2a' : '#58a83a';
        ctx.beginPath(); ctx.moveTo(-1, 0); ctx.lineTo(6, -4.5); ctx.lineTo(5, -1.5); ctx.lineTo(7.5, 0); ctx.lineTo(5, 1.5); ctx.lineTo(6, 4.5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#f3d36b'; for (const yy of [-4.5, 0, 4.5]) { ctx.beginPath(); ctx.arc(yy === 0 ? 7.5 : 6, yy, 0.9, 0, TAU); ctx.fill(); }
      } else { ctx.fillStyle = HORN; ctx.beginPath(); ctx.moveTo(-1.8, -1.9); ctx.lineTo(2.2, -2.3); ctx.lineTo(2.2, 2.3); ctx.lineTo(-1.8, 1.9); ctx.closePath(); ctx.fill(); }
      ctx.restore();
      ctx.strokeStyle = frog ? (shade ? '#4a8a32' : '#7dcf58') : rainbow ? `hsl(${((L.front ? 4 : 1) * 52 + t * 60) % 360},${shade ? 60 : 85}%,${shade ? 58 : 68}%)` : shade ? '#d9d1c1' : FUR;
      line(kTop.x, kTop.y, k.x, k.y, frog ? 9.5 : 7.5);
      if (loOn) line(k.x, k.y, mx, my, 5);
      if (!loOn) { ctx.fillStyle = '#b3131b'; ctx.beginPath(); ctx.arc(sx(k.x), sy(k.y), 2.4 * z, 0, TAU); ctx.fill(); }
    };

    const crush = 1 - 0.4 * crushed;
    const wob = (Math.floor(t * 6) % 3) * 0.05;
    const bare = g && g.shaved; // shaved: pink skin, thinner, and only his beard left
    const SKIN = bare ? '#f1b3a6' : FUR, fl = bare ? 0.03 : 0.14, thin = bare ? 0.82 : 1;
    // the rainbow coat (the rocket's powder): bands along him from tail to nose, slowly shifting
    const rainbow = g && g.rainbow && !bare;
    const coat = (base) => {
      if (!rainbow) return base;
      const gr = ctx.createLinearGradient(sx(P.tail.x), sy(P.tail.y), sx(P.muzzle.x), sy(P.muzzle.y));
      for (let i = 0; i <= 6; i++) gr.addColorStop(i / 6, `hsl(${(i * 52 + t * 60) % 360},85%,68%)`);
      return gr;
    };
    const neckOn = sticks.find((s) => s.kind === 'neck').on;
    const headOn = sticks.find((s) => s.a === P.neck && s.b === P.head).on;
    const tailOn = sticks.find((s) => s.kind === 'tail').on;
    const bodyPath = () => {
      ctx.beginPath();
      const blob = (p, r, dx, dy, bumps, seed) => fluff(ctx, sx(p.x + ux * dy + (bx / bl) * dx), sy(p.y + uy * dy + (by / bl) * dx), r * z * thin, bumps, fl, seed + wob);
      blob(P.hip, 11 * crush, 0, 0, 9, 0.3);
      ctx.moveTo(sx(P.mid.x) + 19 * z, sy(P.mid.y));
      ctx.ellipse(sx(P.mid.x), sy(P.mid.y), 19 * z, 11.5 * z * crush * thin, -spineA, 0, TAU);
      blob(P.shoulder, 12.5 * crush, -1, 2.5, 10, 0.1);
      blob(P.shoulder, 10 * crush, 4, -3, 8, 0);
      if (neckOn) {
        for (let i = 1; i <= 3; i++) {
          const u = i / 4;
          const nx = P.shoulder.x + (P.head.x - P.shoulder.x) * u, ny = P.shoulder.y + (P.head.y - P.shoulder.y) * u;
          fluff(ctx, sx(nx), sy(ny), (8.5 - i * 1.1) * z * thin, 7, bare ? 0.03 : 0.18, i + wob);
        }
      }
      if (tailOn) { ctx.moveTo(sx(P.tail.x) + 3.4 * z, sy(P.tail.y)); ctx.ellipse(sx(P.tail.x), sy(P.tail.y), 3.4 * z, 2.4 * z, 0.5, 0, TAU); }
    };

    // outlines under everything
    for (const L of LEGS) leg(L, 0);
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = lw * 2;
    bodyPath(); ctx.stroke();
    if (burst) gut(ctx, X, Y, z, 0);
    // far legs, the body, near legs
    for (const L of LEGS) if (L.far) leg(L, 1);
    if (burst) gut(ctx, X, Y, z, 1);
    bodyPath();
    ctx.fillStyle = coat(SKIN); ctx.fill('nonzero');
    // shade under his belly
    ctx.save(); bodyPath(); ctx.clip();
    ctx.fillStyle = bare ? 'rgba(200,110,100,0.35)' : 'rgba(160,148,128,0.35)';
    ctx.beginPath(); ctx.ellipse(sx(P.mid.x - ux * 10), sy(P.mid.y - uy * 10), 24 * z, 8 * z, -spineA, 0, TAU); ctx.fill();
    // blood on the wool
    const dmg = dead ? 1 : g ? g.damage : 0;
    if (dmg > 0.05) {
      ctx.fillStyle = `rgba(150,10,14,${Math.min(0.9, 0.3 + dmg)})`;
      const spots = [[-6, 3, 3.5], [8, -2, 3], [-14, -3, 2.6], [3, 7, 2.4], [15, 3, 2.2], [-2, -6, 3], [-10, 6, 3], [12, 6, 2.8]];
      for (let i = 0; i < Math.ceil(dmg * spots.length); i++) {
        const [a, b, r] = spots[i];
        ctx.beginPath(); ctx.ellipse(sx(P.mid.x + (bx / bl) * a + ux * b), sy(P.mid.y + (by / bl) * a + uy * b), r * z, r * 0.7 * z, i, 0, TAU); ctx.fill();
      }
    }
    if (burst) {
      // torn open: a gash and the ribs showing
      ctx.fillStyle = '#7d0a0f';
      ctx.beginPath(); ctx.ellipse(X(P.mid), Y(P.mid), 10 * z, 6 * z, -spineA, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#efe6cf'; ctx.lineWidth = 1.4 * z;
      for (let i = -2; i <= 2; i++) {
        const cx = P.mid.x + (bx / bl) * i * 3.2, cy = P.mid.y + (by / bl) * i * 3.2;
        ctx.beginPath(); ctx.ellipse(sx(cx), sy(cy), 1.2 * z, 5.5 * z, -spineA, -Math.PI / 2, Math.PI / 2); ctx.stroke();
      }
    }
    // the poopy pill: a little more stuck in the wool round his bottom every time he uses it
    const mess = g && !bare ? Math.min(POOP_SPOTS.length, g.poops || 0) : 0;
    for (let i = 0; i < mess; i++) {
      const [a, b, r] = POOP_SPOTS[i];
      const px = sx(P.hip.x + (bx / bl) * a + ux * b), py = sy(P.hip.y + (by / bl) * a + uy * b);
      ctx.fillStyle = i % 3 ? '#6b4423' : '#4f3017';
      ctx.beginPath(); ctx.ellipse(px, py, r * z, r * 0.75 * z, i * 1.3, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,230,190,0.35)'; ctx.beginPath(); ctx.arc(px - r * 0.3 * z, py - r * 0.3 * z, r * 0.3 * z, 0, TAU); ctx.fill();
    }
    ctx.restore();
    for (const L of LEGS) if (!L.far) leg(L, 1);

    // the head, turned along from his head to his muzzle
    const H = P.head, M = P.muzzle;
    const ha = Math.atan2(sy(M.y) - sy(H.y), sx(M.x) - sx(H.x));
    ctx.save();
    ctx.translate(X(H), Y(H)); ctx.rotate(ha); ctx.scale(z, -z * f * (Math.cos(ha) * f < -0.2 && dead ? -1 : 1));
    if (horns > 0) { hornPath(ctx); ctx.fillStyle = HORN; ctx.fill(); }
    if (horns > 1) { ctx.save(); ctx.translate(1.2, 0.5); hornPath(ctx); ctx.fillStyle = '#3a342e'; ctx.fill(); ctx.restore(); }
    // under the helicopter: the downwash whips his beard about
    const hc = g && g.heli, wash = hc && !dead ? Math.max(0, 1 - Math.abs(hc.x - g.cx) / 160) * Math.max(0, 1 - (hc.y - g.cy - 40) / 320) : 0;
    wx = wash * (Math.sin(t * 47) * 3 + Math.sin(t * 19) * 2); wy = wash * (Math.cos(t * 33) * 2 + 1.5);
    headPath(ctx); ctx.strokeStyle = OUTLINE; ctx.lineWidth = lw * 2 / z; ctx.stroke();
    ctx.fillStyle = rainbow ? `hsl(${(6 * 52 + t * 60) % 360},85%,68%)` : SKIN; ctx.fill();
    if (bare) { beardPath(ctx); ctx.fillStyle = FUR; ctx.fill(); }
    ctx.beginPath(); ctx.ellipse(-4.2, 1.5, 3, 1.3, 0.35, 0, TAU); ctx.fillStyle = bare ? '#e79e92' : '#e6dfd0'; ctx.fill();
    ctx.fillStyle = '#2b2622';
    ctx.beginPath(); ctx.ellipse(8.9, -1.2, 1.1, 1.3, 0, 0, TAU); ctx.fill();
    if (dead) {
      if (eyes > 0) { ctx.strokeStyle = '#111'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(0.8, 0.4); ctx.lineTo(2.8, 2.4); ctx.moveTo(0.8, 2.4); ctx.lineTo(2.8, 0.4); ctx.stroke(); }
      else { ctx.fillStyle = '#5a0006'; ctx.beginPath(); ctx.arc(1.8, 1.4, 1.6, 0, TAU); ctx.fill(); }
    } else {
      const scared = g && (g.state === 'tumble' || (g.state === 'golf' && g.golf && g.golf.phase !== 'swing') || g.state === 'wobble' || (g.state === 'air' && g.vy < -700));
      ctx.beginPath(); ctx.arc(1.8, 1.4, scared ? 1.35 : 1.0, 0, TAU); ctx.fill();
      if (scared) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(1.6, 1.4, 0.75, 0, TAU); ctx.fill(); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(1.7, 1.4, 0.35, 0, TAU); ctx.fill(); }
      else { ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(2.1, 1.8, 0.35, 0, TAU); ctx.fill(); }
    }
    if (g && g.hat && !dead) sombrero(ctx);
    ctx.restore();
    if (tongueOn && g && g.frog && !dead) drawTongue(ctx, sx, sy, z);
    if (g && g.state === 'busk' && !dead) guitar(ctx, sx((P.shoulder.x * 0.55 + P.mid.x * 0.45)), sy((P.shoulder.y * 0.55 + P.mid.y * 0.45)), z, -spineA + (f > 0 ? -0.9 : 0.9), f);

    // what broke: stumps, and bone poking out of them
    for (const s of stumps) {
      const dx = s.other.x - s.p.x, dy = s.other.y - s.p.y, d = Math.hypot(dx, dy) || 1;
      const ex = s.p.x + (dx / d) * 5, ey = s.p.y + (dy / d) * 5;
      ctx.strokeStyle = '#efe6cf'; ctx.lineWidth = 1.8 * z;
      ctx.beginPath(); ctx.moveTo(X(s.p), Y(s.p)); ctx.lineTo(sx(ex), sy(ey)); ctx.stroke();
      ctx.fillStyle = '#b3131b'; ctx.beginPath(); ctx.arc(X(s.p), Y(s.p), 2.3 * z, 0, TAU); ctx.fill();
    }
    if (!headOn) { ctx.fillStyle = '#b3131b'; ctx.beginPath(); ctx.arc(X(P.neck), Y(P.neck), 3.5 * z, 0, TAU); ctx.fill(); }
    ctx.restore();
  }

  function gut(ctx, X, Y, z, pass) {
    ctx.beginPath();
    let prev = null;
    for (let i = 0; i < GUT; i++) {
      const p = pts['gut' + i];
      const s = sticks.find((q) => q.b === p);
      if (!prev || !s.on) ctx.moveTo(X(p), Y(p)); else ctx.lineTo(X(p), Y(p));
      prev = p;
    }
    ctx.strokeStyle = pass ? '#d9838a' : '#6b1b22';
    ctx.lineWidth = (pass ? 3.4 : 5) * z;
    ctx.stroke();
    if (pass) { ctx.strokeStyle = 'rgba(255,220,220,0.5)'; ctx.lineWidth = 1 * z; ctx.stroke(); }
  }

  return {
    pts, reset, step, draw, kill, hit, jolt,
    /** 0 to 1: how far his head is down in the grass (only how he looks). */
    get graze() { return graze; }, set graze(v) { graze = v; },
    get dead() { return dead; },
    get centre() { return pts.mid; },
    set onEvent(fn) { onEvent = fn; },
  };
}

// the beard; (wx, wy) blows its tip about (the helicopter's downwash)
let wx = 0, wy = 0;
function beard(ctx) {
  ctx.moveTo(4.5, -3.5);
  ctx.quadraticCurveTo(4.6 + wx * 0.5, -9 + wy * 0.5, 1.6 + wx, -12.5 + wy);
  ctx.quadraticCurveTo(0.4 + wx * 0.8, -9.5 + wy, -0.6 + wx * 1.2, -11 + wy);
  ctx.quadraticCurveTo(-1.6 + wx * 0.4, -6, -1.5, -2.5);
  ctx.closePath();
}
function beardPath(ctx) { ctx.beginPath(); beard(ctx); }

/** A sombrero, on his head (in the head's frame: x along it, y up). */
function sombrero(ctx) {
  ctx.save();
  ctx.translate(0.5, 4.2);
  ctx.rotate(0.12);
  ctx.lineWidth = 0.5; ctx.strokeStyle = '#6b4a1e';
  ctx.fillStyle = '#e8c46a';
  ctx.beginPath(); ctx.ellipse(0, 0, 11, 2.2, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-4.5, 0.6); ctx.quadraticCurveTo(-4.2, 7.5, 0, 7.8); ctx.quadraticCurveTo(4.2, 7.5, 4.5, 0.6); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c8322b'; ctx.fillRect(-4.4, 1.2, 8.8, 1.6);
  ctx.strokeStyle = '#2f8f4e'; ctx.lineWidth = 0.6;
  ctx.beginPath(); for (let i = 0; i <= 10; i++) ctx.lineTo(-9 + i * 1.8, i % 2 ? -0.6 : 0.6); ctx.stroke();
  ctx.restore();
}

/** The bajo sexto, held across his chest. */
function guitar(ctx, x, y, z, a, f) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(a); ctx.scale(z, z * f);
  ctx.fillStyle = '#5b3a1e'; ctx.fillRect(4, -1.2, 22, 2.4); // the neck
  ctx.fillStyle = '#2d1d10'; ctx.fillRect(25, -1.8, 5, 3.6); // the head
  ctx.fillStyle = '#b0753a'; ctx.strokeStyle = '#4a2c12'; ctx.lineWidth = 0.6;
  ctx.beginPath(); ctx.ellipse(-6, 0, 6.5, 6, 0, 0, TAU); ctx.ellipse(2, 0, 5, 4.6, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2d1d10'; ctx.beginPath(); ctx.arc(1, 0, 1.8, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,200,0.7)'; ctx.lineWidth = 0.2;
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(-8, i * 0.45); ctx.lineTo(26, i * 0.45); ctx.stroke(); }
  ctx.restore();
}

function headPath(ctx) {
  ctx.beginPath();
  ctx.ellipse(0, 0, 5.6, 4.2, 0, 0, TAU);
  ctx.moveTo(9, -1.4);
  ctx.ellipse(5, -1.4, 4.3, 2.9, -0.08, 0, TAU);
  beard(ctx);
}

export function hornPath(ctx) {
  ctx.beginPath();
  ctx.moveTo(-0.2, 3.4);
  ctx.quadraticCurveTo(-3.5, 9.2, -8.6, 8.4);
  ctx.quadraticCurveTo(-4.6, 7.6, -2.8, 2.6);
  ctx.closePath();
}
