// What the power-ups do to Jeremy (src/powerups.js names them). Each that takes over from his
// usual self is a state of its own, stepped here: 'chute' (drifting down under a parachute),
// 'rocket' (riding the rainbow rocket), 'ladder' (putting a ladder out to the next ledge and
// walking across it), 'busk' (playing the bajo sexto), 'golf' (smacked along the notes' arc by a
// giant bajo sexto) and 'rescue' (a parachute come down in a
// canyon: a helicopter flies in, drops a rope and carries him back to the ledge he jumped from). 'safe' is where a parachute or the
// music notes leave him when he'd otherwise be stranded or dead: the game starts him again from
// the last ledge without losing a life.
//
// The rest are flags on him that last until the level ends: shaved (glides like a kite), hat
// (the wind lifts him twice as hard) and notes (falls they'll still cushion).
import { POWER } from '../config.js';
import { hash } from './rng.js';
import { CELL } from './terrain.js';
import { LEG, BODY_R, placeOnGround, walkOnto, bodyFromGround, toTumble, startFlight } from './goat.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const TAU = Math.PI * 2;
const wrap = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
const flying = (s) => s === 'air' || s === 'tumble';
const standing = (s) => s === 'stand' || s === 'walk';

/** Can power-up `id` be used now? */
export function canUse(g, id, T) {
  if (g.dead || g.stranded || g.state === 'safe' || g.state === 'rescue') return false;
  switch (id) {
    case 'chute': return flying(g.state);
    case 'poop': return g.state === 'air';
    case 'rocket': return flying(g.state) || standing(g.state);
    case 'ladder': return g.state === 'stand' && !!ladderPlan(g, T);
    default: return false;
  }
}

/** Uses power-up `id` if it can be used now; true if it was. */
export function usePower(g, id, T, C, ev) {
  if (id === 'shaver') { g.shaved = true; ev.push({ type: 'shave', x: g.cx, y: g.cy }); return true; }
  if (id === 'tadpoles') {
    if (!standing(g.state)) return false;
    g.state = 'drink'; g.drinkT = 0; g.vs = 0; g.charging = false; g.walkTo = null;
    ev.push({ type: 'drink', x: g.x, y: g.y });
    bodyFromGround(g);
    return true;
  }
  if (id === 'mum') {
    // the photo comes out (the game shows it); then the hearts
    g.love = true;
    ev.push({ type: 'love', x: g.cx, y: g.cy });
    return true;
  }
  if (id === 'bajo') {
    if (!standing(g.state) && g.state !== 'wobble') return false;
    g.state = 'busk'; g.buskT = 0; g.vs = 0; g.charging = false; g.walkTo = null;
    ev.push({ type: 'busk', x: g.x, y: g.y });
    bodyFromGround(g);
    return true;
  }
  if (!canUse(g, id, T)) return false;
  switch (id) {
    case 'chute':
      g.state = 'chute'; g.vx *= 0.4; g.vy = Math.max(g.vy, -400); g.om = 0; g.air = null;
      ev.push({ type: 'chute', x: g.cx, y: g.cy });
      return true;
    case 'poop': {
      g.vy = Math.max(g.vy, 0) + POWER.poopBoost;
      g.poops = (g.poops || 0) + 1; // and a little more of it stuck in his wool each time
      g.poopSpin = g.air ? g.air.spin : 0; // a full somersault from here is a Poopy Loopy
      g.vx += g.facing * 40;
      const c = Math.cos(g.th), s = Math.sin(g.th);
      ev.push({ type: 'poop', x: g.cx - c * 22, y: g.cy - s * 22, vx: -c * 300, vy: -s * 300 - 200 });
      return true;
    }
    case 'rocket': {
      g.rocketA = flying(g.state) ? Math.atan2(clamp(g.vy, -100, 300) + 250, g.vx || g.facing) : g.facing > 0 ? 0.6 : Math.PI - 0.6;
      if (standing(g.state)) { g.cy += 18; }
      g.state = 'rocket'; g.charging = false; g.walkTo = null; g.air = null; g.om = 0;
      g.ride = { t: 0, turn: 0, mult: 1, fizzle: false };
      ev.push({ type: 'rocket', x: g.cx, y: g.cy });
      return true;
    }
    case 'ladder': {
      const L = ladderPlan(g, T);
      // each ladder goes out at its own speed, from slow to POWER.ladderFast times as fast
      g.ladders = (g.ladders || 0) + 1;
      const fast = 1 + (POWER.ladderFast - 1) * hash(g.ladders * 7 + 3, Math.floor(L.x0));
      g.ladder = { ...L, len: 0, d: 0, phase: 'out', t: 0, fast };
      g.state = 'ladder'; g.x = L.x0 - L.dir * 12; g.facing = L.dir; g.vs = 0; g.charging = false;
      bodyFromGround(g);
      ev.push({ type: 'ladder', x: L.x0, y: L.y0, ok: L.ok });
      return true;
    }
  }
  return false;
}

/** Where a ladder from the ledge he's on would go, towards the next one the way he faces. */
function ladderPlan(g, T) {
  const on = T.platformAt(g.x, g.y);
  if (!on) return null;
  const p = on.p, dir = g.facing, i = T.platforms.indexOf(p), q = T.platforms[i + dir];
  if (!q) return null;
  const x0 = dir > 0 ? p.x1 - 2 : p.x0 + 2, y0 = p.y + 1;
  const tx = dir > 0 ? q.x0 + 8 : q.x1 - 8, ty = q.y + 1;
  const need = Math.hypot(tx - x0, ty - y0);
  let ang = Math.atan2(ty - y0, tx - x0);
  const ok = need <= POWER.ladderLength - POWER.ladderGreen[1] - 4 && Math.abs(Math.sin(ang)) < 0.7;
  if (!ok) { const up = clamp(Math.sin(ang), -0.6, 0.6); ang = dir > 0 ? Math.asin(up) : Math.PI - Math.asin(up); }
  return { p, q, dir, x0, y0, ang, need, ok };
}

/** A parachute or the notes: off the mountain safely, to start again from the last ledge. */
export function safeReset(g, ev, why) {
  g.state = 'safe'; g.vx = g.vy = 0; g.om = 0; g.air = null;
  ev.push({ type: 'safe', why, x: g.cx, y: g.cy });
}

/** The music notes cushion a fall that would have been the end of him. True if they did. */
export function cushion(g, ev) {
  if (!(g.notes > 0)) return false;
  g.notes--;
  safeReset(g, ev, 'notes');
  return true;
}

export function stepPower(g, inp, T, C, dt, ev) {
  if (g.state === 'chute') chute(g, inp, T, C, dt, ev);
  else if (g.state === 'rocket') rocket(g, inp, T, C, dt, ev);
  else if (g.state === 'ladder') ladder(g, inp, T, C, dt, ev);
  else if (g.state === 'busk') busk(g, inp, T, C, dt, ev);
  else if (g.state === 'golf') golf(g, T, C, dt, ev);
  else if (g.state === 'rescue') rescue(g, T, C, dt, ev);
  else if (g.state === 'drink') drink(g, ev);
}

/** Gulping down the jar of tadpoles: then frog legs, and the tongue. */
function drink(g, ev) {
  g.drinkT += 1 / 120;
  if (g.drinkT >= POWER.drinkTime) {
    g.state = 'stand'; g.frog = true;
    ev.push({ type: 'frog', x: g.x, y: g.y });
  }
  bodyFromGround(g);
}

/** Frog legs, on a ledge: now and then he trips on his tongue, and near an edge he teeters. */
export function trip(g, T, C, dt, ev) {
  if (!g.frog || g.charging || (g.state !== 'stand' && g.state !== 'walk')) return;
  g.tripT = (g.tripT || 0) + dt;
  const tick = Math.floor(g.tripT * 4);
  if (tick === Math.floor((g.tripT - dt) * 4)) return;
  // a chance every quarter second, more when walking
  const chance = (g.state === 'walk' ? 2 : 1) / (POWER.tripEvery * 4);
  if (hash(tick, Math.floor(g.x) + 31) >= chance) return;
  const on = T.platformAt(g.x, g.y);
  ev.push({ type: 'trip', x: g.x, y: g.y });
  g.squash = 0.6;
  if (on && on.edge < POWER.tripEdge) {
    g.state = 'wobble'; g.wobbleT = 0; g.walkTo = null;
    g.edgeDir = g.x - on.p.x0 < on.p.x1 - g.x ? -1 : 1;
    g.lean = 0.55;
    bodyFromGround(g);
  }
}

/** Under the heart winds: how strongly one has hold of him at (x, y), 0 to 1. Below a swirl
 *  counts too, all the way down, so there's no falling through. */
export function heartAt(T, x, y) {
  let k = 0;
  for (const s of T.gusts) {
    const dx = (x - s.x) / (s.r * 1.2);
    if (dx * dx >= 1) continue;
    const dy = (y - s.y) / (s.h * 1.2);
    const q = dy < 0 ? dx * dx : dx * dx + dy * dy;
    if (q < 1) k = Math.max(k, 1 - q);
  }
  return k;
}

/** The heart winds carry him up and on, whatever he's doing in the air. */
export function heartLift(g, T, dt) {
  if (!g.love) return false;
  const k = heartAt(T, g.cx, g.cy);
  if (k <= 0) return false;
  const grip = Math.min(1, dt * POWER.loveGrip * (0.4 + k));
  g.vy += (POWER.loveLift - g.vy) * grip;
  g.vx += (POWER.loveForward - g.vx) * grip;
  return true;
}

/** The helicopter, once it has let him go: off it flies, reeling in its rope. */
export function stepHeli(g, dt) {
  const H = g.heli;
  if (!H || H.phase !== 'away') return;
  H.t += dt;
  H.x += H.side * POWER.heliSpeed * 0.8 * dt; H.y += 160 * dt;
  H.rope = Math.max(0, H.rope - POWER.heliRope * 2 * dt);
  if (H.t > 5) g.heli = null;
}

/** Down in a canyon under a parachute: here comes the helicopter. */
function startRescue(g, T, C, gy, ev) {
  placeOnGround(g, T, g.cx, gy);
  const p = g.home || T.start.platform;
  const tx = p === T.start.platform ? T.start.x : (p.x0 + p.x1) / 2;
  const ty = T.surfaceY(tx);
  const side = Math.sign(tx - g.x) || 1;
  // high enough to clear every top between here and there
  let top = Math.max(g.y, ty);
  for (const q of T.platforms) if (q.x1 > Math.min(g.x, tx) - 200 && q.x0 < Math.max(g.x, tx) + 200) top = Math.max(top, q.y);
  const cruise = top + POWER.heliCruise;
  g.state = 'rescue'; g.hung = false; g.facing = side;
  g.heli = { phase: 'in', t: 0, side, x: g.x + side * 1100, y: cruise + 150, rope: 0, tx, ty, cruise };
  bodyFromGround(g);
  ev.push({ type: 'heli', x: g.x, y: g.y });
}

function rescue(g, T, C, dt, ev) {
  const H = g.heli;
  H.t += dt;
  const P = POWER;
  const toward = (x, y, sp) => {
    const dx = x - H.x, dy = y - H.y, d = Math.hypot(dx, dy);
    if (d <= sp * dt) { H.x = x; H.y = y; return true; }
    H.x += (dx / d) * sp * dt; H.y += (dy / d) * sp * dt;
    return false;
  };
  const hang = () => {
    // swinging under it on the rope, legs dangling
    g.hung = true;
    g.cx = H.x + Math.sin(H.t * 2.2) * 6; g.cy = H.y - H.rope;
    g.th = (g.facing > 0 ? 0 : Math.PI) + Math.sin(H.t * 2.2) * 0.12;
    g.x = g.cx; g.y = g.cy - LEG; g.vx = g.vy = 0;
  };
  if (H.phase === 'in') {
    // slowing as it comes over him
    const d = Math.abs(H.x - g.x);
    if (toward(g.x, g.cy + P.heliHover, Math.max(140, Math.min(P.heliSpeed, d * 1.5)))) { H.phase = 'rope'; H.t = 0; ev.push({ type: 'heliRope', x: g.x, y: g.y }); }
    bodyFromGround(g);
  } else if (H.phase === 'rope') {
    H.rope = Math.min(P.heliHover, H.rope + P.heliRope * dt);
    bodyFromGround(g);
    if (H.rope >= P.heliHover && H.t > P.heliHover / P.heliRope + 0.6) { H.phase = 'lift'; H.t = 0; ev.push({ type: 'heliLift', x: g.x, y: g.y }); }
  } else if (H.phase === 'lift') {
    // the rope loops round his middle: up he goes
    H.rope = Math.max(P.heliCarry, H.rope - 40 * dt);
    if (toward(H.x, H.cruise, P.heliClimb)) { H.phase = 'carry'; }
    hang();
  } else if (H.phase === 'carry') {
    if (toward(H.tx, H.cruise, P.heliSpeed * 0.6)) H.phase = 'lower';
    hang();
  } else if (H.phase === 'lower') {
    const down = toward(H.tx, H.ty + LEG + H.rope, P.heliClimb * 0.7);
    hang();
    if (down) {
      g.hung = false;
      placeOnGround(g, T, H.tx, H.ty);
      H.phase = 'away'; H.t = 0;
      ev.push({ type: 'rescued', x: g.x, y: g.y });
    }
  }
}

/** Has he come down on a ledge at (x, y)? Stands him there and says so. */
function arrive(g, T, C, x, y, ev, type) {
  const gy = T.groundAt(x, y + 30, y - 60);
  const on = typeof gy === 'number' ? T.platformAt(x, gy) : null;
  if (!on) return false;
  const p = on.p;
  placeOnGround(g, T, clamp(x, p.x0 + 4, p.x1 - 4), gy);
  g.home = p; g.slope = 0;
  g.state = 'walk';
  walkOnto(g, p, p.x1 - p.x0 < 2 * C.safeFooting ? (p.x0 + p.x1) / 2 : clamp(g.x, p.x0 + C.safeFooting, p.x1 - C.safeFooting));
  ev.push({ type, x: g.x, y: g.y, p });
  if (p.kind === 'finish') ev.push({ type: 'finish' });
  return true;
}

function chute(g, inp, T, C, dt, ev) {
  g.vx += (inp.sx * POWER.chuteDrift - g.vx) * Math.min(1, dt * 2);
  g.vy += (-POWER.chuteSink - g.vy) * Math.min(1, dt * 3);
  g.cx += g.vx * dt; g.cy += g.vy * dt;
  // hanging upright under it, swinging a little as he steers
  const want = (g.facing > 0 ? 0 : Math.PI) - inp.sx * 0.25;
  g.th = wrap(g.th + wrap(want - g.th) * Math.min(1, dt * 4));
  if (Math.abs(inp.sx) > 0.3) g.facing = Math.sign(inp.sx);
  // against a wall: slide down it
  const fv = T.sample(g.cx, g.cy);
  if (fv > -BODY_R) { const [nx, ny] = T.normalAt(g.cx, g.cy); g.cx += nx * (fv + BODY_R); g.cy += ny * (fv + BODY_R); if (g.vx * nx < 0) g.vx = 0; }
  // touching down
  const fy = g.cy - LEG;
  if (T.sample(g.cx, fy) >= 0 || T.sample(g.cx + 12, fy) >= 0 || T.sample(g.cx - 12, fy) >= 0) {
    if (arrive(g, T, C, g.cx, g.cy, ev, 'chuteLand')) return;
    const gy = T.groundAt(g.cx, g.cy + 30, g.cy - 80);
    const y = typeof gy === 'number' ? gy : T.surfaceY(g.cx);
    // on a top, if not quite the ledge: stand there and walk onto it
    const near = T.reachable(g.cx, y, 80, 50);
    if (near && y > near.y - 50) {
      placeOnGround(g, T, g.cx, y);
      g.home = near; g.state = 'walk';
      walkOnto(g, near, clamp(g.x, near.x0 + C.safeFooting, near.x1 - C.safeFooting));
      ev.push({ type: 'chuteLand', x: g.x, y: g.y, p: near });
      if (near.kind === 'finish') ev.push({ type: 'finish' });
      return;
    }
    // down a canyon or a gap: call the helicopter
    startRescue(g, T, C, y, ev);
  }
}

// The rainbow rocket. Riding it, he steers; Jump hops off and it flies on alone. Loop it right
// over and he falls off upside down: it swoops the rest of the way round and shoots off, and if
// he comes down on it in time the flight's points count twice, and it fizzles out and carries
// him down onto the next ledge. Otherwise it speeds off at a random angle. Wherever it hits the
// rock it bursts into coloured powder (he's thrown clear if he was on it), and if he's near,
// his coat is a rainbow until the end of the level. g.ride: the flight (seconds, turning, ×);
// g.rk: the rocket flying without him.

/** Where the rocket is, under him. */
const under = (g) => [g.cx + Math.sin(g.rocketA) * 20, g.cy - Math.cos(g.rocketA) * 20];

function inside(T, x) { return x > T.gx0 + 60 && x < T.gx0 + (T.nx - 1) * CELL - 60; }

/** The flight's over (ev 'rocketScore' with its points, if it's worth any). */
function endRide(g, ev) {
  const R = g.ride;
  if (!R) return;
  const pts = Math.round(R.t * POWER.rocketScore) * R.mult;
  if (pts > 0) ev.push({ type: 'rocketScore', pts, mult: R.mult, x: g.cx, y: g.cy });
  g.ride = null;
}

/** It bursts at (x, y): powder everywhere, and his coat a rainbow if he's near. */
function burst(g, x, y, ev) {
  ev.push({ type: 'rocketBurst', x, y });
  if (Math.hypot(g.cx - x, g.cy - y) < POWER.rocketPowder && !g.dead) { g.rainbow = true; ev.push({ type: 'rainbow', x: g.cx, y: g.cy }); }
}

/** Does the rocket, at (x, y) heading a, touch the rock? Off the sides of the level never counts. */
function rocketHits(T, x, y, a) {
  const c = Math.cos(a), s = Math.sin(a);
  for (const [lx, ly] of [[30, 0], [0, -6], [-28, 0]]) {
    const px = x + c * lx - s * ly, py = y + s * lx + c * ly;
    if (!inside(T, px)) continue;
    if (T.sample(px, py) >= 0) return [px, py];
  }
  return null;
}

function rocket(g, inp, T, C, dt, ev) {
  const R = g.ride || (g.ride = { t: 0, turn: 0, mult: 1, fizzle: false });
  R.t += dt;
  if (inp.jumpPressed && !R.fizzle) {
    // hop off, flying on with its speed; it carries on without him
    const v = POWER.rocketSpeed * 0.8;
    const [rx, ry] = under(g);
    g.rk = { x: rx, y: ry, a: g.rocketA, v: POWER.rocketSpeed, phase: 'free', t: 0 };
    g.cy += 10;
    endRide(g, ev);
    fly(g, Math.cos(g.rocketA) * v, Math.sin(g.rocketA) * v + 200, ev);
    ev.push({ type: 'rocketOff', x: g.cx, y: g.cy });
    return;
  }
  const a0 = g.rocketA;
  if (R.fizzle) {
    // caught again: it's spent, and glides him down onto the next ledge ahead
    const q = R.to;
    const tx = q ? (q.x0 + q.x1) / 2 : g.cx + g.facing * 400, ty = q ? q.y + (Math.abs(tx - g.cx) > 160 ? 140 : 30) : g.cy - 200;
    const want = Math.atan2(ty - g.cy, tx - g.cx);
    g.rocketA = wrap(g.rocketA + clamp(wrap(want - g.rocketA), -POWER.rocketTurn * dt, POWER.rocketTurn * dt));
    R.v = Math.max(POWER.rocketSpeed * POWER.rocketFizzle, (R.v || POWER.rocketSpeed) - 200 * dt);
  } else {
    g.rocketA = wrap(g.rocketA - inp.sx * POWER.rocketTurn * dt);
    // the sky has a ceiling, and the level sides
    if (g.cy > T.gy1 - 120 && Math.abs(R.turn) < 1.5 && Math.sin(g.rocketA) > 0) g.rocketA = wrap(g.rocketA - Math.sign(Math.cos(g.rocketA) || 1) * 1.5 * dt);
    if (!inside(T, g.cx + Math.cos(g.rocketA) * 300)) g.rocketA = wrap(g.rocketA + 2 * dt * (Math.sin(g.rocketA) >= 0 ? 1 : -1));
  }
  R.turn += wrap(g.rocketA - a0);
  const sp = R.v || POWER.rocketSpeed;
  g.vx = Math.cos(g.rocketA) * sp; g.vy = Math.sin(g.rocketA) * sp;
  g.cx += g.vx * dt; g.cy += g.vy * dt;
  g.facing = g.vx >= 0 ? 1 : -1;
  g.th = g.rocketA;
  // looped right over: he's upside down, and lets go
  if (!R.fizzle && Math.abs(R.turn) >= Math.PI) {
    const [rx, ry] = under(g);
    g.rk = { x: rx, y: ry, a: g.rocketA, v: POWER.rocketSpeed, phase: 'swoop', t: 0, dir: Math.sign(R.turn), left: Math.PI, ride: R };
    g.ride = null;
    fly(g, g.vx * 0.4, g.vy * 0.4, ev);
    ev.push({ type: 'rocketLoop', x: g.cx, y: g.cy });
    return;
  }
  // the rocket rides under him: it touches the rock first
  const c = Math.cos(g.rocketA), s = Math.sin(g.rocketA);
  for (const [lx, ly] of [[0, -24], [28, -22], [-26, -22], [34, -10]]) {
    const px = g.cx + c * lx - s * ly, py = g.cy + s * lx + c * ly;
    if (!inside(T, px) || T.sample(px, py) < 0) continue;
    // gently onto a ledge: he steps off (a spent rocket's gone; otherwise it waits for him)
    if ((s < 0.35 || R.fizzle) && arrive(g, T, C, px, py, ev, 'rocketLand')) { if (R.fizzle) ev.push({ type: 'rocketSpent', x: px, y: py }); endRide(g, ev); return; }
    if (R.fizzle) {
      // spent: it just fizzles out against the rock, and he drops off (no burst)
      ev.push({ type: 'rocketSpent', x: px, y: py }); endRide(g, ev);
      fly(g, -Math.cos(g.rocketA) * 60, 60, ev);
      return;
    }
    crash(g, px, py, ev);
    return;
  }
  if (inside(T, g.cx) && T.sample(g.cx, g.cy + 10) > -BODY_R) { if (R.fizzle) { ev.push({ type: 'rocketSpent', x: g.cx, y: g.cy }); endRide(g, ev); fly(g, 0, 60, ev); } else crash(g, g.cx, g.cy, ev); }
}

/** Off the rocket into the air, from where he is (startFlight alone puts him back on his feet). */
function fly(g, vx, vy, ev) {
  const { cx, cy, th } = g;
  startFlight(g, vx, vy, ev);
  g.cx = cx; g.cy = cy; g.th = th;
  Object.assign(g.air, { x0: cx, y0: cy, top: cy });
}

/** Riding it into the rock: it bursts, and he's thrown clear. */
function crash(g, x, y, ev) {
  endRide(g, ev);
  burst(g, x, y, ev);
  const [nx, ny] = [-Math.cos(g.rocketA), -Math.sin(g.rocketA)];
  g.cx += nx * 16; g.cy += ny * 16 + 10;
  fly(g, nx * 220, 320 + Math.max(0, ny) * 100, ev);
  g.om = -g.facing * 5;
}

/** The rocket on its own: flying on, swooping round, waiting for him, speeding off. */
export function stepRocket(g, T, C, dt, ev) {
  const K = g.rk;
  if (!K) return;
  K.t += dt; K.age = (K.age || 0) + dt;
  if (K.phase === 'swoop') {
    const d = Math.min(K.left, POWER.rocketTurn * POWER.rocketSwoop * dt);
    K.a = wrap(K.a + K.dir * d); K.left -= d;
    if (K.left <= 0) { K.phase = 'dash'; K.t = 0; }
  } else if (K.phase === 'dash') {
    // off to the right, fast
    K.a = wrap(K.a + clamp(wrap(0 - K.a), -6 * dt, 6 * dt));
    K.v = Math.min(POWER.rocketSpeed * POWER.rocketDash, K.v + 600 * dt);
    if (K.t > POWER.rocketCatchTime) {
      K.phase = 'away'; K.t = 0;
      const r = hash(Math.floor(K.x), Math.floor(K.y) + 17) * 2 - 1;
      K.a = r * POWER.rocketAwayAngle; K.v = POWER.rocketSpeed * POWER.rocketAway;
      if (K.ride) { const R = K.ride; K.ride = null; g.ride = R; endRide(g, ev); }
      ev.push({ type: 'rocketAway', x: K.x, y: K.y });
    }
  }
  K.x += Math.cos(K.a) * K.v * dt; K.y += Math.sin(K.a) * K.v * dt;
  // landing back on it, while it swoops round or shoots off
  if ((K.phase === 'swoop' || K.phase === 'dash') && K.age > 0.4 && g.state === 'air' && Math.hypot(g.cx - K.x, g.cy - 20 - K.y) < POWER.rocketCatch) {
    const R = K.ride || { t: 0, turn: 0, mult: 1 };
    R.mult = 2; R.fizzle = true; R.turn = 0; R.v = K.v;
    // the next ledge ahead, to come down on
    R.to = T.platforms.find((p) => p.x0 > g.cx + 40 && p.kind !== 'start') || T.finish;
    g.rk = null; g.ride = R;
    g.state = 'rocket'; g.rocketA = K.a; g.air = null; g.om = 0;
    g.cx = K.x - Math.sin(K.a) * 20; g.cy = K.y + Math.cos(K.a) * 20;
    ev.push({ type: 'rocketCatch', x: g.cx, y: g.cy });
    return;
  }
  const hit = rocketHits(T, K.x, K.y, K.a);
  if (hit) {
    g.rk = null;
    if (K.ride) { g.ride = K.ride; endRide(g, ev); }
    burst(g, hit[0], hit[1], ev);
    return;
  }
  // gone, far off or up into the sky
  if (K.t > 8 || !inside(T, K.x) || K.y > T.gy1 + 400) {
    g.rk = null;
    if (K.ride) { g.ride = K.ride; endRide(g, ev); }
    ev.push({ type: 'rocketGone' });
  }
}

/** The ladder's zone at its length now: 'red' (short), 'orange', 'yellow', 'green' (just
 *  right: it reaches) or 'over' (too far: red again). A ladder that can't reach is all red. */
export function ladderZone(L) {
  if (!L.ok) return 'red';
  const d = L.len - L.need;
  if (d > POWER.ladderGreen[1]) return 'over';
  if (d >= POWER.ladderGreen[0]) return 'green';
  if (d >= POWER.ladderYellow) return 'yellow';
  if (d >= POWER.ladderOrange) return 'orange';
  return 'red';
}

/** Stops a ladder going out: it holds or it doesn't, by the zone it stopped in. */
export function stopLadder(g, ev) {
  const L = g.ladder;
  if (!L || L.phase !== 'out') return false;
  const zone = ladderZone(L);
  const fail = POWER.ladderFail[zone] ?? 1;
  // the luck of it, from where it stopped (the same stop always ends the same way)
  const holds = fail < 1 && hash(Math.floor(L.len * 16) + Math.floor(L.t * 960), Math.floor(L.x0 * 8)) >= fail;
  if (holds) {
    // near enough: it catches the far lip
    L.len = L.need; L.phase = 'cross';
    ev.push({ type: 'ladderReach', x: L.x0, y: L.y0, zone });
  } else {
    L.phase = 'fall'; L.t = 0; L.broke = zone === 'over';
    ev.push({ type: 'ladderFall', x: L.x0, y: L.y0, zone, broke: L.broke });
  }
  return true;
}

function ladder(g, inp, T, C, dt, ev) {
  const L = g.ladder;
  L.t += dt;
  if (L.phase === 'out') {
    // out it goes until he stops it (Use again, or Jump)
    L.len += POWER.ladderSpeed * (L.fast || 1) * dt;
    if (inp.jumpPressed) stopLadder(g, ev);
    else if (L.len >= (L.ok ? Math.min(POWER.ladderLength, L.need + POWER.ladderGreen[1] + POWER.ladderOver) : POWER.ladderLength)) {
      // left too long: it snaps under its own weight
      L.phase = 'fall'; L.t = 0; L.broke = true;
      ev.push({ type: 'ladderFall', x: L.x0, y: L.y0, zone: 'over', broke: true });
    }
    bodyFromGround(g);
  } else if (L.phase === 'cross') {
    // up the rungs to the other side
    const sp = C.walkSpeed * 0.8;
    L.d = Math.min(L.need, L.d + sp * dt);
    const c = Math.cos(L.ang), s = Math.sin(L.ang);
    g.x = L.x0 + c * L.d; g.y = L.y0 + s * L.d;
    g.slope = Math.atan(s / c);
    g.vs = sp * L.dir;
    const p0 = g.phase;
    g.phase = (g.phase + (sp * dt) / 30) % 1;
    for (const k of [0.1, 0.35, 0.6, 0.85]) if (p0 < k && g.phase >= k) ev.push({ type: 'rung', x: g.x, y: g.y });
    bodyFromGround(g);
    if (L.d >= L.need) {
      const q = L.q;
      g.ladder = null;
      placeOnGround(g, T, clamp(g.x, q.x0 + 4, q.x1 - 4), q.y);
      g.home = q; g.state = 'walk';
      walkOnto(g, q, q.x1 - q.x0 < 2 * C.safeFooting ? (q.x0 + q.x1) / 2 : clamp(g.x + L.dir * C.safeFooting, q.x0 + C.safeFooting, q.x1 - C.safeFooting));
      ev.push({ type: 'ladderOff', x: g.x, y: g.y, p: q, fast: L.fast || 1 });
      if (q.kind === 'finish') ev.push({ type: 'finish' });
    }
  } else if (L.t > 1.4) {
    // it fell; he watches it go
    g.ladder = null; g.state = 'stand';
    ev.push({ type: 'ladderLost', x: g.x, y: g.y });
    bodyFromGround(g);
  } else bodyFromGround(g);
}

function busk(g, inp, T, C, dt, ev) {
  const t0 = g.buskT;
  g.buskT += dt;
  // clop, clop: his hind hooves keep time
  if (Math.floor(g.buskT * 4) !== Math.floor(t0 * 4)) ev.push({ type: 'clop', x: g.x, y: g.y, beat: Math.floor(g.buskT * 4) });
  if (g.buskT >= POWER.buskTime) {
    g.state = 'stand'; g.hat = true; g.notes = POWER.notes;
    ev.push({ type: 'buskEnd', x: g.x, y: g.y });
  }
  bodyFromGround(g);
}

// The giant bajo swing. With the notes round him, up and down on a ledge lay them out in an arc
// along the arrow (g.arc, 0 to 1: the further up, the further it reaches), and Jump, instead of
// a jump, brings down a giant bajo sexto behind him that lines up like a golfer, waggles, swings
// right back and smacks him off along the arc exactly. At its end he skids to a halt on a ledge
// (a Musico Bono), or he hits the rock and the bajo comes back, scoops him up and puts him back
// where he started. g.golf: { phase: 'swing' | 'fly' | 'screech' | 'crash' | 'scoop', t, path,
// end, land, from }.

const GOLF_DT = 1 / 60;

/** The arc from where he stands: its points (one every GOLF_DT of flight), where it ends
 *  ([x, y], or null if it never touches), the ledge it comes down on (or null), and its length. */
export function golfPath(g, T) {
  const k = clamp(g.arc || 0, 0, 1), V = POWER.golfSpeed[0] + (POWER.golfSpeed[1] - POWER.golfSpeed[0]) * k;
  let x = g.cx, y = g.cy, vx = Math.cos(g.aim) * V, vy = Math.sin(g.aim) * V, len = 0;
  const pts = [[x, y]];
  for (let t = 0; t < POWER.golfMaxTime; t += GOLF_DT) {
    vy -= POWER.golfGravity * GOLF_DT;
    const nx = x + vx * GOLF_DT, ny = y + vy * GOLF_DT;
    if (!inside(T, nx) || ny < T.gy0) return { pts, end: null, land: null, len };
    len += Math.hypot(nx - x, ny - y);
    x = nx; y = ny; pts.push([x, y]);
    if (pts.length > 6 && T.sample(x, y) > -BODY_R * 0.6) {
      const gy = vy < 0 ? T.groundAt(x, y + 30, y - 40) : null;
      const on = typeof gy === 'number' ? T.platformAt(x, gy) : null;
      return { pts, end: [x, y], land: on ? on.p : null, gy, len };
    }
  }
  return { pts, end: null, land: null, len };
}

/** Jump with the arc out: the swing begins. */
export function startGolf(g, T, ev) {
  const P = golfPath(g, T);
  g.golf = { phase: 'swing', t: 0, path: P.pts, end: P.end, land: P.land, gy: P.gy, len: P.len, dir: Math.cos(g.aim) >= 0 ? 1 : -1, from: { x: g.x, y: g.y, cx: g.cx, cy: g.cy, home: g.home } };
  g.state = 'golf'; g.charging = false; g.charge = 0; g.vs = 0; g.walkTo = null;
  g.notes = Math.max(0, g.notes - 1); g.arc = 0;
  ev.push({ type: 'golfStart', x: g.x, y: g.y });
}

function golf(g, T, C, dt, ev) {
  const G = g.golf;
  G.t += dt;
  if (G.phase === 'swing') {
    bodyFromGround(g);
    if (G.t >= POWER.golfHit) { G.phase = 'fly'; G.t = 0; g.air = null; ev.push({ type: 'golfHit', x: g.cx, y: g.cy, dur: G.path.length * GOLF_DT }); }
    return;
  }
  if (G.phase === 'fly') {
    // along the arc exactly, legs going like the clappers
    const f = G.t / GOLF_DT, i = Math.min(G.path.length - 1, Math.floor(f)), j = Math.min(G.path.length - 1, i + 1), u = f - Math.floor(f);
    const [ax, ay] = G.path[i], [bx, by] = G.path[j];
    g.cx = ax + (bx - ax) * u; g.cy = ay + (by - ay) * u;
    g.vx = (bx - ax) / GOLF_DT; g.vy = (by - ay) / GOLF_DT;
    g.facing = G.dir; g.th = G.dir > 0 ? Math.atan2(g.vy, g.vx) * 0.4 : Math.PI + Math.atan2(g.vy, -g.vx) * -0.4;
    if (f < G.path.length - 1) return;
    if (G.land) {
      const p = G.land;
      placeOnGround(g, T, clamp(G.end[0], p.x0 + 6, p.x1 - 6), G.gy);
      g.state = 'golf'; g.home = p; g.facing = G.dir;
      G.phase = 'screech'; G.t = 0; G.v = Math.min(260, Math.abs(g.vx) * 0.6 + 60);
      ev.push({ type: 'golfLand', x: g.x, y: g.y });
      return;
    }
    G.phase = 'crash'; G.t = 0; G.at = [g.cx, g.cy];
    ev.push({ type: 'golfCrash', x: g.cx, y: g.cy, impact: Math.hypot(g.vx, g.vy) });
    return;
  }
  if (G.phase === 'screech') {
    // skidding to a halt, never off the end of the ledge
    const p = G.land;
    G.v = Math.max(0, G.v - (G.v / POWER.golfScreech + 120) * dt);
    const nx = clamp(g.x + G.dir * G.v * dt, p.x0 + C.edgeStop, p.x1 - C.edgeStop);
    const gy = T.groundAt(nx, g.y + 24, g.y - 24);
    if (typeof gy === 'number') { g.x = nx; g.y = gy; }
    bodyFromGround(g);
    if (G.t >= POWER.golfScreech + 0.5) {
      // dusted himself off: a Musico Bono
      g.golf = null; g.state = 'stand'; g.vs = 0; g.home = p;
      g.aim = G.dir > 0 ? Math.min(g.aim, 84 * Math.PI / 180) : Math.max(g.aim, 96 * Math.PI / 180);
      ev.push({ type: 'musico', x: g.x, y: g.y, p, len: G.len, same: p === G.from.home });
      if (p.kind === 'finish') ev.push({ type: 'finish' });
    }
    return;
  }
  if (G.phase === 'crash') {
    // in a heap where he hit, sliding down a little
    const fv = T.sample(g.cx, g.cy);
    if (fv > -BODY_R) { const [nx, ny] = T.normalAt(g.cx, g.cy); g.cx += nx * (fv + BODY_R); g.cy += ny * (fv + BODY_R); }
    else g.cy -= 60 * dt;
    if (G.t >= POWER.golfCrashTime) { G.phase = 'scoop'; G.t = 0; G.at = [g.cx, g.cy]; ev.push({ type: 'golfScoop', x: g.cx, y: g.cy }); }
    return;
  }
  if (G.phase === 'scoop') {
    // carried back on the bajo, up and over to where he started
    const u = Math.min(1, G.t / POWER.golfScoop), e = u * u * (3 - 2 * u);
    const [ax, ay] = G.at, F = G.from;
    g.cx = ax + (F.cx - ax) * e; g.cy = ay + (F.cy - ay) * e + Math.sin(Math.PI * e) * 160;
    g.facing = G.dir; g.th = G.dir > 0 ? 0 : Math.PI;
    if (u >= 1) {
      placeOnGround(g, T, F.x, F.y);
      g.home = F.home; g.golf = null; g.facing = G.dir;
      ev.push({ type: 'golfBack', x: g.x, y: g.y });
    }
  }
}
