// Jeremy's movement. States:
//   stand   on a ledge, aiming (left/right turns the arrow) and charging a jump (hold Jump)
//   walk    walking himself to safe footing after a landing, or walked by the player
//   wobble  landed too near an edge: teetering while rocks fall away. A little lean rights
//           itself; past the tipping point he goes over, unless taps of Jump push him back
//   hang    hanging off a ledge's lip by his front legs: taps of Jump haul him up, or he lets go
//   air     flying: the stick turns him (left/right) and opens or closes his legs (up/down);
//           opened out he glides, and the canyons' wind swirls catch him
//   tumble  a rolling ball of goat, bouncing off rock and taking knocks
// On the ground (x, y) is the point between his hooves; in the air (cx, cy) is his body's centre.
// The input record is { left, right, jump, jumpPressed, sx, sy }: walking 0..1, the stick
// -1..1 (sy +1 opens him out, -1 curls him up). Things worth a sound or a puff of dust are
// pushed onto `ev` as { type, … }; nothing here touches the screen or the speakers.
import { WALL } from './terrain.js';
import { birdAt } from './hazards.js';
import { stepPower, stepHeli, stepRocket, startGolf, cushion, trip, heartLift } from './powers.js';
import { POWER, BOMB } from '../config.js';

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrap = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };

export const BODY_R = 16; // his size as a ball, tumbling
export const LEG = 23; // body centre above his hooves, standing
const HOOVES = [[13, -1], [-14, -1]]; // in his frame; y scaled by leg length
const PROBES = [[28, 7], [22, 15], [2, 13], [-22, 4]];

export function createGoat(T) {
  const g = {
    state: 'stand', x: 0, y: 0, vs: 0, facing: 1, slope: 0,
    cx: 0, cy: 0, vx: 0, vy: 0, th: 0, om: 0, s: 0,
    aim: 50 * DEG, charge: 0, charging: false,
    walkTo: null, wobbleT: 0, edgeDir: 1, phase: 0, time: 0,
    damage: 0, dead: false, stranded: false, still: 0, squash: 0,
    air: null, tumbleTop: 0, home: T.start.platform, open: 0.5, wind: [0, 0],
  };
  placeOnGround(g, T, T.start.x, T.start.y);
  return g;
}

/** Stands him on the ground at (x, y), at rest. */
export function placeOnGround(g, T, x, y) {
  g.state = 'stand';
  g.x = x; g.y = y; g.vs = 0; g.om = 0; g.air = null; g.still = 0; g.walkTo = null; g.walkP = null; g.tumbleT = 0;
  g.charging = false; g.charge = 0;
  const yf = T.groundAt(x + 13, y + 30, y - 60), yb = T.groundAt(x - 13, y + 30, y - 60);
  g.slope = typeof yf === 'number' && typeof yb === 'number' ? Math.atan2(yf - yb, 26) : 0;
  bodyFromGround(g);
}

/** Sends him walking (or scrambling) to x on platform p. */
export function walkOnto(g, p, x) { g.walkTo = x; g.walkP = p; g.walkT = 0; }

/** Back on the last ledge he stood on. */
export function respawn(g, T) {
  const p = g.home || T.start.platform;
  g.dead = false; g.stranded = false; g.damage = 0; g.s = 0; g.vx = g.vy = 0; g.ladder = null; g.heli = null; g.hung = false; g.golf = null; g.arc = 0; g.bomb = null; g.skeleton = null;
  const x = p === T.start.platform ? T.start.x : (p.x0 + p.x1) / 2;
  g.facing = 1; g.aim = 50 * DEG;
  placeOnGround(g, T, x, T.surfaceY(x));
}

export function bodyFromGround(g) {
  const A = g.slope;
  const h = LEG * (1 - 0.2 * Math.max(0, -g.s)) - (g.charging ? 6 * g.charge : 0);
  g.cx = g.x - Math.sin(A) * h;
  g.cy = g.y + Math.cos(A) * h;
  let nose = A;
  if (g.state === 'wobble') {
    // tipping towards the edge, rocking as he fights it
    const tip = g.lean * 0.55 + Math.sin(g.wobbleT * 21) * (0.06 + 0.14 * g.lean);
    nose -= g.edgeDir * tip;
    g.cx += g.edgeDir * g.lean * 7;
  }
  if (g.state === 'busk' || g.state === 'drink') {
    // up on his hind legs, playing or drinking
    const up = Math.min(1, (g.state === 'drink' ? g.drinkT : g.buskT) * 3) * 1.05;
    nose += up * g.facing;
    g.cx = g.x - g.facing * 9 * up; g.cy = g.y + h + 8 * up;
  }
  g.th = g.facing > 0 ? nose : nose + Math.PI;
}

export function stepGoat(g, inp, T, C, dt, ev) {
  g.time += dt;
  const want = g.state === 'air' || g.state === 'tumble' ? clamp(inp.sy, -1, 1) : 0;
  g.s += (want - g.s) * Math.min(1, dt * 9);
  if (g.state === 'stand' || g.state === 'walk' || g.state === 'wobble') {
    ground(g, inp, T, C, dt, ev); trip(g, T, C, dt, ev);
    // on the last summit however he got there (landed, scrambled up, walked on): he's made it
    const f = T.finish;
    if (f && !g.finished && (g.state === 'stand' || g.state === 'walk' || g.state === 'wobble') && g.x >= f.x0 - 1 && Math.abs(g.y - f.y) < 40) { g.finished = true; ev.push({ type: 'finish' }); }
  }
  else if (g.state === 'air') air(g, inp, T, C, dt, ev);
  else if (g.state === 'tumble') tumble(g, inp, T, C, dt, ev);
  else if (g.state === 'hang') hang(g, inp, T, C, dt, ev);
  else if (g.state !== 'safe') stepPower(g, inp, T, C, dt, ev);
  if (g.bomb && g.state !== 'air') g.bomb = null;
  stepHeli(g, dt);
  stepRocket(g, T, C, dt, ev);
  // a full somersault after a poop, still in the air: a Poopy Loopy
  if (g.poopSpin != null) {
    if (g.state !== 'air' || !g.air) g.poopSpin = null;
    else if (Math.abs(g.air.spin - g.poopSpin) >= Math.PI * 2 * 0.97) { g.poopSpin = null; ev.push({ type: 'poopLoop', x: g.cx, y: g.cy }); }
  }
  g.squash *= Math.exp(-dt * 9);
}

// ---------------------------------------------------------------------------------------
function ground(g, inp, T, C, dt, ev) {
  if (g.stranded) return;
  if (g.state === 'wobble') {
    g.wobbleT += dt;
    // frog legs: half the balance (twice as quick over, each tap worth half)
    if (inp.jumpPressed) { g.lean -= C.tapPush * (g.frog ? POWER.frogTap : 1); ev.push({ type: 'tap', x: g.x, y: g.y }); }
    // below the tipping point he rights himself; past it, over he goes
    g.lean += C.tipRate * (g.frog ? POWER.frogTip : 1) * (g.lean - C.tipPoint) * dt;
    if (Math.floor(g.wobbleT * 10) !== Math.floor((g.wobbleT - dt) * 10) && ((g.wobbleT * 7.3) % 1) < 0.3 + g.lean) ev.push({ type: 'pebble', x: g.x + g.edgeDir * 12, y: g.y, lean: g.lean });
    if (g.lean <= 0.02) { g.state = 'walk'; g.lean = 0; ev.push({ type: 'recover', x: g.x, y: g.y }); }
    else if (g.lean >= 1) {
      const p = g.walkP || T.platformAt(g.x, g.y)?.p;
      if (p) { startHang(g, p, g.edgeDir, 0, ev); return; }
    }
    bodyFromGround(g);
    return;
  }
  // a press of Jump stops him walking and starts the charge
  if (g.state === 'walk' && g.walkTo == null && inp.jumpPressed) { g.state = 'stand'; g.vs = 0; }
  // aiming: left and right turn the arrow, over the top to face the other way
  if (g.state === 'stand') {
    if (Math.abs(inp.sx) > 0.12) g.aim = clamp(g.aim - inp.sx * C.aimRate * DEG * dt, 6 * DEG, 174 * DEG);
    const face = g.aim < Math.PI / 2 - 0.02 ? 1 : g.aim > Math.PI / 2 + 0.02 ? -1 : g.facing;
    if (face !== g.facing) { g.facing = face; ev.push({ type: 'turn' }); }
    // the bajo's notes: up and down lay them out in an arc along the arrow; Jump, and the bajo swings
    if (g.notes > 0 && !g.charging) {
      const was = g.arc || 0;
      g.arc = clamp(was + inp.sy * dt / POWER.golfArcRate, 0, 1);
      if ((g.arc > 0) !== (was > 0)) ev.push({ type: g.arc > 0 ? 'arcOut' : 'arcIn', x: g.cx, y: g.cy });
      if (g.arc > 0 && inp.jumpPressed) { startGolf(g, T, ev); return; }
    } else if (!(g.notes > 0)) g.arc = 0;
    if (inp.jumpPressed && !g.charging) { g.charging = true; g.charge = 0; ev.push({ type: 'charge' }); }
    if (g.charging) {
      g.charge = Math.min(1, g.charge + dt / C.chargeTime);
      if (!inp.jump) { jump(g, C, ev); return; }
    }
  }

  // walking: himself to safe footing, or the player along a ledge's flat top (never off it,
  // and never down or up the rock: that's what jumps are for)
  const drive = g.charging ? 0 : clamp(inp.right - inp.left, -1, 1);
  const here = T.platformAt(g.x, g.y);
  const arrive = () => { g.state = 'stand'; g.walkTo = null; g.walkP = null; g.vs = 0; ev.push({ type: 'ready' }); };
  let target = 0;
  if (g.state === 'walk' && g.walkTo != null) {
    g.walkT += dt;
    const d = g.walkTo - g.x;
    if (Math.abs(d) < 1.5) arrive();
    else if (g.walkT > C.scrambleTime && g.walkP) {
      // too steep to walk: he hauls himself up onto the ledge
      g.x = g.walkTo; g.y = g.walkP.y; g.slope = 0;
      ev.push({ type: 'hoof', x: g.x, y: g.y, strength: 0.6, snowy: g.y > T.snowY(g.x) });
      arrive();
    } else { target = Math.sign(d) * Math.min(C.walkSpeed * 1.4, 15 + Math.abs(d) * 3); g.facing = Math.sign(d); }
  } else if (Math.abs(drive) > 0.06 && here) {
    const p = here.p;
    const room = drive > 0 ? p.x1 - C.edgeStop - g.x : g.x - (p.x0 + C.edgeStop);
    target = room > 0 ? drive * C.walkSpeed * Math.min(1, room / 10) : 0;
    g.facing = Math.sign(drive);
    g.state = room > 0 ? 'walk' : 'stand'; g.walkTo = null;
  } else if (g.state === 'walk') g.state = 'stand';
  if (g.state === 'stand' && g.facing !== (g.aim < Math.PI / 2 ? 1 : -1) && Math.abs(g.aim - Math.PI / 2) > 0.03) g.aim = Math.PI - g.aim;
  g.vs += (target - g.vs) * Math.min(1, dt * 8);
  if (g.state === 'stand' && Math.abs(g.vs) < 1) g.vs = 0;
  if (here && g.walkTo == null) {
    const p = here.p;
    if ((g.vs > 0 && g.x >= p.x1 - C.edgeStop) || (g.vs < 0 && g.x <= p.x0 + C.edgeStop)) g.vs = 0;
  }
  const A = g.slope;
  const step = g.vs * dt;
  if (Math.abs(step) > 0.0005) {
    const nx = g.x + Math.cos(A) * step, ny = g.y + Math.sin(A) * step;
    let gy = T.groundAt(nx, ny + 24, ny - 14);
    // scrambling up to a ledge, he can step up higher than walking
    if (typeof gy !== 'number' && g.walkP) gy = T.groundAt(nx, Math.max(ny, g.walkP.y) + 24, ny - 40);
    if (typeof gy !== 'number') g.vs = 0;
    else {
      const yf = T.groundAt(nx + 13, gy + 26, gy - 40), yb = T.groundAt(nx - 13, gy + 26, gy - 40);
      g.slope = typeof yf === 'number' && typeof yb === 'number' ? Math.atan2(yf - yb, 26) : Math.atan((gy - g.y) / (nx - g.x || 1e-6));
      g.x = nx; g.y = gy;
    }
    const sp = Math.abs(g.vs);
    const p0 = g.phase;
    g.phase = (g.phase + (sp * dt) / 36) % 1;
    for (const k of [0.1, 0.35, 0.6, 0.85]) if (p0 < k && g.phase >= k && sp > 5) ev.push({ type: 'hoof', x: g.x, y: g.y, strength: 0.3, snowy: g.y > T.snowY(g.x) });
  }
  const on = T.platformAt(g.x, g.y);
  if (on && g.state === 'stand') g.home = on.p;
  bodyFromGround(g);
}

function jump(g, C, ev) {
  const power = (C.jumpMin + (C.jumpMax - C.jumpMin) * g.charge) * (g.frog ? POWER.frogJump : 1);
  g.charging = false;
  ev.push({ type: 'jump', power, charge: g.charge, x: g.x, y: g.y });
  leaveGround(g, Math.cos(g.aim) * power, Math.sin(g.aim) * power, ev);
  g.squash = -0.5;
  g.charge = 0;
}

export function startFlight(g, vx, vy, ev) { leaveGround(g, vx, vy, ev); }

function leaveGround(g, vx, vy, ev) {
  g.state = 'air';
  g.vx = vx; g.vy = vy;
  g.charging = false;
  bodyFromGround(g);
  g.om = 0;
  g.air = { y0: g.cy, x0: g.cx, top: g.cy, t: 0, spin: 0, glide: 0, lift: 0 };
  ev.push({ type: 'airborne' });
}

// ---------------------------------------------------------------------------------------
function local(g, lx, ly) {
  const c = Math.cos(g.th), s = Math.sin(g.th), f = g.facing;
  return [g.cx + c * lx - s * ly * f, g.cy + s * lx + c * ly * f];
}

/** How much the wind can catch him: none curled up tight, all of it opened right out. */
export function openness(s) { return clamp((s + 1) / 2, 0, 1) ** 1.3; }

function air(g, inp, T, C, dt, ev) {
  const tuck = Math.max(0, -g.s), str = Math.max(0, g.s);
  const open = openness(g.s);
  g.open = open;
  // turning himself: the stick spins him, faster curled up
  const rate = C.airTurn * (1 + 0.8 * tuck - 0.4 * str) * (g.shaved ? POWER.shaveTurn : 1);
  if (Math.abs(inp.sx) > 0.12) g.om += (-inp.sx * rate - g.om) * Math.min(1, dt * C.airTurnResponse);
  else g.om *= Math.exp(-dt * (0.5 + 2.5 * str));

  // the air moves in the swirls; he feels it relative to himself, as much as he's open to it
  const [wx, wy0] = T.windAt(g.cx, g.cy);
  const wy = wy0 > 0 && g.hat ? wy0 * POWER.hatLift : wy0; // the hat catches the updraughts
  g.wind = [wx, wy];
  heartLift(g, T, dt);
  const rx = g.vx - wx * open, ry = g.vy - wy * open;
  let ax = 0, ay = -C.gravity;
  const sp = Math.hypot(rx, ry);
  if (sp > 1) {
    const gam = Math.atan2(ry, rx);
    const aw = wrap(g.th - gam); // nose against the air, in world terms
    const gl = clamp((g.s - 0.1) / 0.9, 0, 1);
    let drag = C.airDrag * (1 - 0.3 * tuck) + C.glideDrag * open * 0.5;
    if (gl > 0 && Math.abs(aw) < Math.PI / 2) {
      const aoa = aw * g.facing; // > 0 nose up
      let L = C.glideLift * gl * sp * sp * Math.sin(2 * aoa) * (g.shaved ? POWER.shaveLift : 1);
      L = clamp(L, -C.gravity * 3, C.gravity * 3);
      let px = -ry / sp, py = rx / sp;
      const ux = -Math.sin(g.th) * g.facing, uy = Math.cos(g.th) * g.facing;
      if (px * ux + py * uy < 0) { px = -px; py = -py; }
      ax += px * L; ay += py * L;
      drag += C.glideDrag * gl * (0.3 + 3 * Math.sin(aoa) ** 2);
      if (Math.abs(inp.sx) <= 0.12) {
        const want = -(aoa - C.glideTrim * DEG) * g.facing * 4 * gl;
        g.om += (want - g.om) * Math.min(1, dt * 6 * gl);
      }
      if (g.air) g.air.glide += gl * Math.abs(g.vx) * dt;
    }
    ax -= (rx / sp) * drag * sp * sp;
    ay -= (ry / sp) * drag * sp * sp;
  }
  g.vx += ax * dt; g.vy += ay * dt;
  if (g.bombs) bomb(g, T, tuck, wx, wy, dt, ev);
  g.cx += g.vx * dt; g.cy += g.vy * dt;
  g.th = wrap(g.th + g.om * dt);
  if (g.air) {
    g.air.t += dt; g.air.spin += g.om * dt;
    if (g.cy > g.air.top) g.air.top = g.cy;
  }

  // birds: flying into one knocks him sideways and sets him spinning
  if (T.birds && T.birds.length && g.time > (g.birdT || 0)) {
    for (const b of T.birds) {
      const p = birdAt(b, g.time);
      const dx = g.cx - p.x, dy = g.cy - p.y;
      if (dx * dx + dy * dy < C.birdReach * C.birdReach) {
        const d = Math.hypot(dx, dy) || 1;
        g.vx += (dx / d) * C.birdKnock + p.vx * 0.5; g.vy += (dy / d) * C.birdKnock * 0.5 + 120;
        g.om += (dx > 0 ? -1 : 1) * 7;
        g.birdT = g.time + 0.6;
        ev.push({ type: 'bird', kind: b.kind, x: p.x, y: p.y });
        break;
      }
    }
  }

  // touching rock: hooves first is a landing, anything else a crash
  const legH = LEG - 6 * tuck;
  let hoof = null;
  for (const [lx, ly] of HOOVES) {
    const p = local(g, lx, ly * legH);
    if (T.sample(p[0], p[1]) >= 0) { hoof = p; break; }
  }
  let body = null;
  for (const [lx, ly] of PROBES) {
    const p = local(g, lx, ly);
    if (T.sample(p[0], p[1]) >= 0) { body = p; break; }
  }
  if (!hoof && !body) return;
  const at = hoof || body;
  const [nx, ny] = T.normalAt(at[0], at[1]);
  const vn = -(g.vx * nx + g.vy * ny);
  const ux = -Math.sin(g.th) * g.facing, uy = Math.cos(g.th) * g.facing;
  const align = ux * nx + uy * ny;
  if (vn < 0 || (g.air && g.air.t < 0.1 && vn < 200) || (!hoof && vn < 120)) {
    const pen = Math.max(0, T.sample(at[0], at[1])) + 0.5;
    g.cx += nx * pen; g.cy += ny * pen;
    if (vn > 0) { g.vx += nx * vn; g.vy += ny * vn; }
    return;
  }
  if (g.bomb && g.bomb.phase === 'dive' && g.bomb.heat >= BOMB.crater && !(g.notes > 0)) {
    // a bomb: into the rock so fast there's a crater, and only his skeleton left in it
    ev.push({ type: 'crater', x: at[0], y: at[1], nx, ny, impact: vn });
    g.cx = at[0] + nx * 6; g.cy = at[1] + ny * 6; g.vx = g.vy = 0; g.om = 0;
    g.skeleton = { x: at[0], y: at[1], a: Math.atan2(ny, nx) - Math.PI / 2 };
    g.bomb = null;
    toTumble(g, 0, 0, 0, ev, 'crater', C, 0);
    die(g, ev, 'crater');
    return;
  }
  const safe = C.landSafe * (1 + C.tuckBonus * tuck) * (1 - C.stretchPenalty * str);
  if (vn > safe * C.landDeath) {
    if (cushion(g, ev)) return;
    ev.push({ type: 'splat', impact: vn, x: at[0], y: at[1] });
    toTumble(g, g.vx * 0.2, g.vy * 0.1, g.om, ev, 'splat', C, 0);
    die(g, ev, 'splat');
    return;
  }
  if (hoof && align > Math.cos(C.landAngle * DEG) && ny > 0.45) {
    land(g, T, C, nx, ny, vn, safe, at, ev);
    return;
  }
  // just under a ledge's lip: he hooks a leg over and hauls himself up
  const lip = vn < safe ? T.reachable(at[0], at[1], C.grabReach, C.grabDepth) : null;
  if (lip && at[1] < lip.y + 10) {
    const side = Math.abs(at[0] - lip.x0) < Math.abs(at[0] - lip.x1) ? -1 : 1;
    ev.push({ type: 'land', impact: vn, safe, x: side < 0 ? lip.x0 : lip.x1, y: lip.y, snowy: lip.y > T.snowY(at[0]), drop: 0, airTime: g.air ? g.air.t : 0, spin: g.air ? g.air.spin : 0, glide: g.air ? g.air.glide : 0, grab: true });
    startHang(g, lip, side, clamp(1 - (lip.y - at[1]) / C.grabDepth, 0, 1) * 0.3, ev);
    return;
  }
  toTumble(g, g.vx * 0.7, g.vy * 0.7, g.om || -g.facing * 4, ev, 'crash', C, Math.max(0, vn));
}

/** Hanging off platform p's edge (side -1: its left edge, +1: its right) by his front legs. */
function startHang(g, p, side, haul, ev) {
  g.state = 'hang';
  g.hangP = p; g.hangSide = side; g.haul = haul; g.hangT = 0; g.lean = 0;
  g.x = side < 0 ? p.x0 : p.x1; g.y = p.y;
  g.facing = -side; g.aim = g.facing > 0 ? 50 * DEG : 130 * DEG;
  g.vs = 0; g.om = 0; g.air = null; g.charging = false; g.home = p;
  g.vx = g.vy = 0;
  hangBody(g);
  ev.push({ type: 'hang', x: g.x, y: g.y });
}

function hangBody(g) {
  const a = 1.15 - 0.75 * g.haul; // nose up the rock, levelling as he hauls himself over
  g.cx = g.x - g.facing * (14 - 8 * g.haul);
  g.cy = g.y - 22 + 22 * g.haul + Math.sin(g.hangT * 9) * 1.5;
  g.th = g.facing > 0 ? a : Math.PI - a;
}

function hang(g, inp, T, C, dt, ev) {
  g.hangT += dt;
  if (inp.jumpPressed) { g.haul += C.haulTap; ev.push({ type: 'haul', x: g.x, y: g.y, haul: g.haul }); }
  g.haul = Math.max(0, g.haul - C.haulSlip * dt);
  if (Math.floor(g.hangT * 6) !== Math.floor((g.hangT - dt) * 6)) ev.push({ type: 'pebble', x: g.x - g.facing * 4, y: g.y - 10, lean: 0.5 });
  if (g.haul >= 1) {
    // over the top
    const p = g.hangP;
    g.state = 'walk'; g.x += g.facing * 4; g.y = p.y; g.slope = 0; g.haul = 0;
    walkOnto(g, p, p.x1 - p.x0 < 2 * C.safeFooting ? (p.x0 + p.x1) / 2 : g.facing > 0 ? p.x0 + C.safeFooting : p.x1 - C.safeFooting);
    ev.push({ type: 'recover', x: g.x, y: g.y, haul: true });
    bodyFromGround(g);
    return;
  }
  if (g.hangT > C.hangTime) {
    // his grip goes
    ev.push({ type: 'letgo', x: g.x, y: g.y });
    g.cx = g.x - g.facing * (BODY_R + 8); g.cy = g.y - 34;
    toTumble(g, -g.facing * 60, -40, g.facing * 3, ev, 'letgo', C, 0);
    return;
  }
  hangBody(g);
}

function land(g, T, C, nx, ny, vn, safe, at, ev) {
  const a = g.air;
  let gx = g.cx;
  let gy = T.groundAt(gx, g.cy + 6, g.cy - 70);
  if (typeof gy !== 'number') { gx = at[0]; gy = T.groundAt(at[0], at[1] + 30, at[1] - 40); }
  if (typeof gy !== 'number') { gx = at[0]; gy = at[1]; }
  const hard = vn > safe;
  const info = {
    type: 'land', impact: vn, safe, x: gx, y: gy, snowy: gy > T.snowY(gx),
    drop: a ? a.top - gy : 0, airTime: a ? a.t : 0, spin: a ? a.spin : 0, glide: a ? a.glide : 0, tucked: g.s < -0.3,
  };
  const vx0 = g.vx;
  const ground = (state) => {
    g.state = state;
    g.x = gx; g.y = gy; g.vs = 0; g.om = 0; g.air = null;
    g.squash = clamp(vn / safe, 0.2, 1);
  };
  // on a ledge: safe, though near the edge he teeters
  const on = T.platformAt(gx, gy);
  if (on) {
    ground('stand');
    g.slope = 0;
    g.home = on.p;
    if (hard) g.damage = Math.min(0.9, g.damage + ((vn - safe) / (safe * (C.landDeath - 1))) * 0.5);
    const p = on.p;
    walkOnto(g, p, p.x1 - p.x0 < 2 * C.safeFooting ? (p.x0 + p.x1) / 2 : Math.min(p.x1 - C.safeFooting, Math.max(p.x0 + C.safeFooting, gx)));
    if (on.edge < C.edgeWobble || hard) {
      g.state = 'wobble'; g.wobbleT = 0;
      g.edgeDir = gx - p.x0 < p.x1 - gx ? -1 : 1;
      g.lean = clamp(Math.max(0, 1 - on.edge / C.edgeWobble) * 0.7 + Math.max(0, vx0 * g.edgeDir) * C.leanFromSpeed + (hard ? 0.15 : 0), 0.05, 0.97);
      info.wobble = true; info.lean = g.lean;
    } else if (Math.abs(g.walkTo - gx) > 1) g.state = 'walk';
    info.on = true; info.clean = !info.wobble && !hard; info.edge = on.edge; info.p = p;
    ev.push(info);
    bodyFromGround(g);
    if (p.kind === 'finish' && !g.finished) { g.finished = true; ev.push({ type: 'finish' }); }
    return;
  }
  // near a ledge: scramble up to it
  const near = ny > 0.55 ? T.reachable(gx, gy, C.autoWalk, C.climbReach) : null;
  if (near) {
    ground('walk');
    g.slope = Math.atan2(-nx, ny);
    walkOnto(g, near, Math.min(near.x1 - C.safeFooting, Math.max(near.x0 + C.safeFooting, gx)));
    info.scramble = true;
    ev.push(info);
    bodyFromGround(g);
    return;
  }
  ev.push(info);
  // the bottom of a canyon: he's stranded
  if (ny > 0.8 && gy < (g.home ? g.home.y : gy) - 500) {
    ground('stand');
    g.slope = Math.atan2(-nx, ny);
    bodyFromGround(g);
    if (cushion(g, ev)) return;
    g.stranded = true;
    ev.push({ type: 'stranded' });
    return;
  }
  // a steep side or a crevasse: no footing at all
  toTumble(g, g.vx * 0.6, g.vy * 0.3, -g.facing * 3, ev, 'slip', C, hard ? vn : 0);
}

// ---------------------------------------------------------------------------------------
export function toTumble(g, vx, vy, om, ev, why, C, impact = 0) {
  if (g.state !== 'air' && g.state !== 'tumble' && g.state !== 'hang') bodyFromGround(g);
  g.state = 'tumble';
  g.vx = vx; g.vy = vy;
  g.om = om || -g.facing * (Math.hypot(vx, vy) / BODY_R) * 0.4;
  g.still = 0; g.tumbleT = 0; g.air = null; g.charging = false;
  g.tumbleTop = g.home ? g.home.y : g.cy;
  if (impact > 0 && C) hurt(g, impact, C, ev);
  ev.push({ type: 'tumble', why, x: g.cx, y: g.cy, impact });
}

function hurt(g, impact, C, ev) {
  if (impact <= C.tumbleHurt || g.state === 'safe') return;
  const tuck = Math.max(0, -g.s);
  g.damage += ((impact - C.tumbleHurt) / (C.tumbleDeath - C.tumbleHurt)) * (1 - 0.4 * tuck);
  if (g.damage >= 1) die(g, ev, 'knocks');
}

/** Something else ended him (a bear, say). */
export function kill(g, ev, why) { if (g.state !== 'safe' && g.state !== 'rescue') { if (g.state !== 'tumble') toTumble(g, 0, 120, g.facing * 4, ev, why, null, 0); die(g, ev, why); } }

/** Something knocked him flying (an animal's butt). */
export function knock(g, vx, vy, ev) {
  if (g.dead || g.state === 'safe' || g.state === 'rocket' || g.state === 'chute' || g.state === 'rescue') return;
  g.charging = false; g.walkTo = null; g.ladder = null;
  leaveGround(g, vx, vy, ev);
  g.om = -Math.sign(vx) * 5;
}

// Bomb Pulls (g.bombs, the setting). g.bomb: { phase: 'dive' | 'pull' | 'fire', heat 0 to 1, t,
// out: seconds since he was last in a wind swirl, swirl: whether the pull began in one,
// gust and top: the swirl he dived into and where he was when he first dived in it,
// level: whether he levelled out deep enough (null till he does) }.
// A pull counts only if he dives through BOMB.depth of the swirl's height and levels out in
// its last BOMB.last, at the bottom; the rocket fires once his nose is up.
function bomb(g, T, tuck, wx, wy, dt, ev) {
  const nx = Math.cos(g.th), ny = Math.sin(g.th);
  const down = tuck >= BOMB.tuck && ny < -Math.cos(BOMB.cone * DEG);
  let B = g.bomb;
  if (!B) {
    if (!down) return;
    B = g.bomb = { phase: 'dive', heat: 0, t: 0, out: 9 };
    ev.push({ type: 'bombDive', x: g.cx, y: g.cy });
  }
  B.out = Math.hypot(wx, wy) > BOMB.wind ? 0 : B.out + dt;
  B.t += dt;
  const sp = Math.hypot(g.vx, g.vy);
  if (B.phase === 'dive') {
    if (down) {
      if (B.gust == null) {
        const i = T.gusts.findIndex(G => swirlSpan(G, g.cx) > 0 && Math.abs(g.cy - G.y) < swirlSpan(G, g.cx));
        if (i >= 0) { B.gust = i; B.top = g.cy; }
      }
      g.vx += nx * BOMB.accel * dt; g.vy += ny * BOMB.accel * dt;
      B.heat = Math.min(1, sp / BOMB.hot);
    } else if (B.heat >= BOMB.pullHeat) {
      // out of it, hot: the pull (it only fires if it began in a swirl, or just out of one)
      B.phase = 'pull'; B.t = 0; B.swirl = B.gust != null && B.out <= BOMB.window; B.level = null;
      ev.push({ type: 'bombPullStart', x: g.cx, y: g.cy, swirl: B.swirl });
    } else if ((B.heat -= dt * 1.5) <= 0) g.bomb = null;
  } else if (B.phase === 'pull') {
    B.heat = Math.max(0.3, B.heat - dt * 0.3);
    if (B.swirl) {
      // pulling out of the dive: he turns twice as fast, and his speed swings round with his nose
      g.th = wrap(g.th + g.om * dt);
      const k = Math.min(1, dt * BOMB.swing), v = sp * Math.exp(-dt * BOMB.pullDrag);
      const dx = g.vx / (sp || 1) + (nx - g.vx / (sp || 1)) * k, dy = g.vy / (sp || 1) + (ny - g.vy / (sp || 1)) * k, d = Math.hypot(dx, dy) || 1;
      g.vx = (dx / d) * v; g.vy = (dy / d) * v;
    }
    if (B.swirl && B.level == null && g.vy >= 0) {
      // levelled out: deep enough in the swirl, after a long enough dive?
      const G = T.gusts[B.gust], half = swirlSpan(G, g.cx), bottom = G.y - half;
      const why = half <= 0 || g.cy < bottom ? 'late' : g.cy > bottom + BOMB.last * 2 * half ? 'early' : B.top - g.cy < BOMB.depth * 2 * half ? 'short' : '';
      B.level = !why;
      if (why) ev.push({ type: 'bombMiss', why, x: g.cx, y: g.cy });
    }
    if (B.swirl && B.level === false) { B.phase = 'cool'; B.t = 0; }
    else if (B.swirl && B.level && ny > Math.cos(BOMB.up * DEG)) {
      // nose up: the sparks catch, and he's a rocket
      const v = Math.max(BOMB.boost, sp);
      g.vx = nx * v; g.vy = ny * v; g.om = 0;
      B.phase = 'fire'; B.t = 0;
      ev.push({ type: 'bombPull', x: g.cx, y: g.cy, pts: BOMB.score });
    } else if (B.t > BOMB.pullTime) { B.phase = 'cool'; B.t = 0; }
  } else if (B.phase === 'fire') {
    // the burn: along his nose, still flying fast
    const v = Math.max(sp, BOMB.boost * 0.9);
    g.vx = nx * v; g.vy = ny * v;
    if (B.t > BOMB.burn) { B.phase = 'cool'; B.t = 0; B.heat = 0.6; ev.push({ type: 'bombBurnt', x: g.cx, y: g.cy }); }
  } else if ((B.heat -= dt * 0.8) <= 0) g.bomb = null; // cooling off
}

/** Half a wind swirl's height at x (0 outside it): it's an ellipse. */
function swirlSpan(G, x) {
  const q = 1 - ((x - G.x) * (x - G.x)) / (G.r * G.r);
  return q > 0 ? G.h * Math.sqrt(q) : 0;
}

function die(g, ev, why) {
  if (g.dead) return;
  if (cushion(g, ev)) return;
  g.dead = true;
  g.damage = 1;
  g.charging = false;
  ev.push({ type: 'death', why, x: g.cx, y: g.cy });
}

function tumble(g, inp, T, C, dt, ev) {
  const tuck = Math.max(0, -g.s);
  g.vy -= C.gravity * dt;
  heartLift(g, T, dt);
  const sp = Math.hypot(g.vx, g.vy);
  if (sp > 1) { const d = C.airDrag * sp * dt; g.vx -= g.vx * d; g.vy -= g.vy * d; }
  g.cx += g.vx * dt; g.cy += g.vy * dt;
  g.th = wrap(g.th + g.om * dt);
  let contact = false;
  const R = BODY_R * (1 - 0.15 * tuck);
  for (let iter = 0; iter < 2; iter++) {
    const fv = T.sample(g.cx, g.cy);
    if (fv <= -R) break;
    const [nx, ny] = T.normalAt(g.cx, g.cy);
    const pen = fv + R;
    g.cx += nx * pen; g.cy += ny * pen;
    const vn = g.vx * nx + g.vy * ny;
    if (vn < 0) {
      const impact = -vn;
      g.vx -= (1 + C.bounce) * vn * nx; g.vy -= (1 + C.bounce) * vn * ny;
      const tx = ny, ty = -nx;
      const vt = g.vx * tx + g.vy * ty;
      g.om += (-vt / R - g.om) * 0.35;
      g.vx -= tx * vt * 0.1; g.vy -= ty * vt * 0.1;
      if (impact > 90) ev.push({ type: 'knock', impact, x: g.cx - nx * R, y: g.cy - ny * R, dead: g.dead });
      if (!g.dead) hurt(g, impact, C, ev);
      if (g.state === 'safe') return;
    }
    contact = true;
  }
  if (g.dead || g.state === 'safe') return;
  // too far down a crevasse is the end of him
  if (g.cy < g.tumbleTop - C.fatalFall) { ev.push({ type: 'knock', impact: 900, x: g.cx, y: g.cy - R }); die(g, ev, 'fall'); return; }
  if (contact && Math.hypot(g.vx, g.vy) < 60 && Math.abs(g.om) < 5) g.still += dt;
  else g.still = Math.max(0, g.still - dt * 2);
  g.tumbleT = (g.tumbleT || 0) + dt;
  // rolling to a stop; or, wedged and rocking on a slope too long, he gets his legs under him anyway
  const stuck = g.tumbleT > C.tumbleGiveUp && contact && Math.hypot(g.vx, g.vy) < 250;
  if (g.still > C.recoverTime || stuck) {
    let gy = T.groundAt(g.cx, g.cy + 10, g.cy - 60);
    if (typeof gy !== 'number') { if (!stuck) return; gy = T.surfaceY(g.cx); }
    const on = T.platformAt(g.cx, gy);
    const near = on ? on.p : T.reachable(g.cx, gy, C.autoWalk, C.grabDepth);
    const inCanyon = T.canyons.some((c) => g.cx > c.x0 && g.cx < c.x1);
    if (!near && !inCanyon) {
      // wedged down a crack between spikes: there's no coming back from that
      ev.push({ type: 'knock', impact: 900, x: g.cx, y: g.cy - R });
      die(g, ev, 'fall');
      return;
    }
    placeOnGround(g, T, g.cx, gy);
    if (near) {
      g.state = 'walk';
      walkOnto(g, near, Math.min(near.x1 - C.safeFooting, Math.max(near.x0 + C.safeFooting, g.cx)));
      ev.push({ type: 'getup', x: g.x, y: g.y });
    } else if (!cushion(g, ev)) {
      g.stranded = true;
      ev.push({ type: 'stranded' });
    }
  }
}
