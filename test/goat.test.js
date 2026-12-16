import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate } from '../src/sim/terrain.js';
import { createGoat, stepGoat, respawn, openness } from '../src/sim/goat.js';
import { TERRAIN, GOAT, TICK, levelParams } from '../src/config.js';

const I = (o = {}) => ({ left: 0, right: 0, jump: false, jumpPressed: false, sx: 0, sy: 0, ...o });
const level = (n) => generate(TERRAIN, levelParams(n));
const DEG = Math.PI / 180;

function run(g, T, inp, secs, ev = []) {
  for (let t = 0; t < secs; t += TICK) stepGoat(g, typeof inp === 'function' ? inp(g, t) : inp, T, GOAT, TICK, ev);
  return ev;
}
/** Stands him at the right-hand edge of platform p, aimed at `deg`, then charges for `charge` and lets go. */
function leap(T, p, deg, charge, x = p.x1 - 12) {
  const g = createGoat(T);
  g.home = p; respawn(g, T); g.x = x; g.y = p.y; g.aim = deg * DEG;
  const ev = [];
  stepGoat(g, I({ jump: true, jumpPressed: true }), T, GOAT, TICK, ev);
  while (g.charge < charge && g.charge < 1) stepGoat(g, I({ jump: true }), T, GOAT, TICK, ev);
  stepGoat(g, I(), T, GOAT, TICK, ev);
  return { g, ev };
}
/** Flies until he's down; `stick` gives the stick each tick. */
function fly(g, T, ev, stick = () => ({})) {
  for (let t = 0; (g.state === 'air' || g.state === 'tumble') && t < 30; t += TICK) stepGoat(g, I(stick(g, t)), T, GOAT, TICK, ev);
  return ev;
}

test('he starts standing on the summit', () => {
  const T = level(1), g = createGoat(T);
  assert.equal(g.state, 'stand');
  assert.ok(T.platformAt(g.x, g.y));
  run(g, T, I(), 1);
  assert.equal(g.state, 'stand');
});

test('left and right turn the aim, and past straight up he faces the other way', () => {
  const T = level(1), g = createGoat(T);
  const a0 = g.aim;
  run(g, T, I({ sx: -1 }), 0.3);
  assert.ok(g.aim > a0);
  run(g, T, I({ sx: -1 }), 3);
  assert.equal(g.facing, -1);
  assert.ok(g.aim > Math.PI / 2);
  run(g, T, I({ sx: 1 }), 4);
  assert.equal(g.facing, 1);
});

test('holding Jump charges it; letting go jumps along the arrow, harder the longer it was held', () => {
  const T = level(1);
  const speeds = [0.2, 0.9].map((c) => {
    const { g, ev } = leap(T, T.platforms[0], 50, c, T.start.x);
    assert.equal(g.state, 'air');
    const j = ev.find((e) => e.type === 'jump');
    assert.ok(j && Math.abs(j.charge - c) < 0.05);
    assert.ok(Math.abs(Math.atan2(g.vy, g.vx) - 50 * DEG) < 0.05, 'along the arrow');
    return Math.hypot(g.vx, g.vy);
  });
  assert.ok(speeds[1] > speeds[0] * 1.5);
});

test('a press of Jump while walking stops him and starts the charge', () => {
  const T = level(1), g = createGoat(T);
  run(g, T, I({ right: 1 }), 0.4);
  assert.equal(g.state, 'walk');
  stepGoat(g, I({ jump: true, jumpPressed: true }), T, GOAT, TICK, []);
  assert.equal(g.state, 'stand');
  assert.ok(g.charging);
});

test('a well-judged hop lands on the next spike; far too hard or too soft does not', () => {
  const T = level(3);
  const a = T.platforms[1], b = T.platforms[2];
  let good = 0;
  for (let c = 0.05; c <= 1; c += 0.05) {
    const { g, ev } = leap(T, a, 45, c);
    fly(g, T, ev, (gg) => ({ sy: gg.vy < 0 ? -1 : 0 }));
    run(g, T, I(), 2, ev);
    if (!g.dead && T.platformAt(g.x, g.y)?.p === b) good++;
  }
  assert.ok(good >= 1, 'some charge lands it');
  // a tap barely leaves the ledge, a full charge at a flat angle sails over
  for (const [deg, c] of [[80, 0], [12, 1]]) {
    const { g, ev } = leap(T, a, deg, c);
    fly(g, T, ev);
    const on = !g.dead && T.platformAt(g.x, g.y);
    assert.ok(!on || on.p !== b, `aim ${deg}, charge ${c}`);
  }
});

test('missing the spikes tumbles him down the crack and kills him', () => {
  const T = level(3);
  const i = T.platforms.findIndex((p, k) => k > 0 && p.kind === 'spike' && T.platforms[k + 1] && T.platforms[k + 1].x0 - p.x1 > 120 && !T.canyons.some((c) => c.left === p));
  const a = T.platforms[i];
  const { g, ev } = leap(T, a, 30, 0, a.x1 - 3);
  fly(g, T, ev);
  run(g, T, I(), 6, ev);
  assert.ok(ev.some((e) => e.type === 'tumble'));
  assert.ok(g.dead);
  assert.ok(ev.some((e) => e.type === 'death'));
});

test('landing by the edge makes him wobble while rocks fall, then walk in from it', () => {
  const T = level(1);
  const p = T.platforms[2];
  const g = createGoat(T);
  g.state = 'air'; g.air = { y0: p.y + 60, x0: p.x0, top: p.y + 60, t: 1, spin: 0, glide: 0 };
  g.cx = p.x0 + 6; g.cy = p.y + 40; g.vx = 60; g.vy = -200; g.th = 0; g.facing = 1; g.s = -0.5;
  const ev = run(g, T, I({ sy: -0.5 }), 0.2);
  assert.equal(g.state, 'wobble');
  assert.ok(ev.find((e) => e.type === 'land').wobble);
  run(g, T, I(), 3, ev);
  assert.ok(ev.some((e) => e.type === 'pebble'));
  assert.ok(ev.some((e) => e.type === 'recover'));
  assert.equal(g.state, 'stand');
  assert.ok(g.x - p.x0 >= GOAT.safeFooting - 2, `${g.x - p.x0}`);
});

test('just short of a ledge, he hangs off its lip: taps of Jump haul him up, or he lets go', () => {
  const T = level(1);
  const p = T.canyons[0].right;
  const hangOff = () => {
    const g = createGoat(T);
    g.state = 'air'; g.air = { y0: p.y, x0: p.x0, top: p.y, t: 1, spin: 0, glide: 0 };
    g.cx = p.x0 - 30; g.cy = p.y - 25; g.vx = 300; g.vy = 0; g.th = 0; g.facing = 1; g.s = 0;
    const ev = run(g, T, I(), 0.2);
    assert.ok(ev.find((e) => e.type === 'land')?.grab, 'grabbed');
    assert.equal(g.state, 'hang');
    return { g, ev };
  };
  const a = hangOff();
  run(a.g, T, (g, t) => I({ jumpPressed: Math.floor(t * 6) !== Math.floor((t - TICK) * 6) }), 1.5, a.ev);
  run(a.g, T, I(), 3, a.ev);
  assert.equal(a.g.state, 'stand');
  assert.equal(T.platformAt(a.g.x, a.g.y).p, p);
  const b = hangOff();
  run(b.g, T, I(), GOAT.hangTime + 0.2, b.ev);
  assert.ok(b.ev.some((e) => e.type === 'letgo'));
  assert.equal(b.g.state, 'tumble');
});

test('teetering past the tipping point he goes over the edge, unless taps of Jump save him', () => {
  const T = level(1);
  const p = T.platforms[2];
  const teeter = () => {
    const g = createGoat(T);
    g.state = 'air'; g.air = { y0: p.y + 60, x0: p.x1, top: p.y + 60, t: 1, spin: 0, glide: 0 };
    g.cx = p.x1 - 2; g.cy = p.y + 40; g.vx = 120; g.vy = -200; g.th = 0; g.facing = 1; g.s = -0.5;
    const ev = run(g, T, I({ sy: -0.5 }), 0.2);
    assert.equal(g.state, 'wobble');
    assert.ok(g.lean > GOAT.tipPoint);
    return { g, ev };
  };
  const a = teeter();
  run(a.g, T, (g, t) => I({ jumpPressed: Math.floor(t * 8) !== Math.floor((t - TICK) * 8) }), 1, a.ev);
  run(a.g, T, I(), 3, a.ev);
  assert.ok(a.ev.some((e) => e.type === 'recover'));
  assert.equal(a.g.state, 'stand');
  const b = teeter();
  run(b.g, T, I(), 1.5, b.ev);
  assert.equal(b.g.state, 'hang');
});

test('opened out he falls slower than curled up, and the swirls lift him only when open', () => {
  const T = level(1);
  const fall = (sy) => {
    const g = createGoat(T);
    g.state = 'air'; g.air = { y0: 0, x0: 0, top: 9e9, t: 1, spin: 0, glide: 0 };
    g.cx = -400; g.cy = T.top + 1200; g.vx = 300; g.vy = 0; g.th = 0; g.s = sy;
    run(g, T, I({ sy }), 2);
    return g.vy;
  };
  assert.ok(fall(1) > fall(-1) + 200);
  assert.ok(openness(1) === 1 && openness(-1) === 0);
  const s = T.gusts[0];
  const lift = (sy) => {
    const g = createGoat(T);
    g.state = 'air'; g.air = { y0: 0, x0: 0, top: 9e9, t: 1, spin: 0, glide: 0 };
    g.cx = s.x; g.cy = s.y + s.h * 0.3; g.vx = 0; g.vy = -600; g.th = -Math.PI / 2; g.s = sy;
    run(g, T, I({ sy }), 0.25);
    return g.vy;
  };
  assert.ok(lift(1) > -100, 'thrown back up');
  assert.ok(lift(-1) < -700, 'curled up, he drops straight through');
});

test('the deeper he falls into a swirl before opening, the higher it throws him', () => {
  const T = level(1);
  const s = T.gusts[0];
  const peak = (vy) => {
    const g = createGoat(T);
    g.state = 'air'; g.air = { y0: 0, x0: 0, top: 9e9, t: 1, spin: 0, glide: 0 };
    g.cx = s.x; g.cy = s.y + s.h * 0.5; g.vx = 0; g.vy = vy; g.th = 0; g.s = 1;
    let top = -1e9;
    for (let t = 0; t < 3; t += TICK) { stepGoat(g, I({ sy: 1 }), T, GOAT, TICK, []); top = Math.max(top, g.vy); if (g.state !== 'air') break; }
    return top;
  };
  assert.ok(peak(-900) > peak(-300));
});

test('every canyon can be glided across', () => {
  // a crude pilot: launch, then open and curl at searched times, curl and level out to land
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const n of [1, 4]) {
    const T = level(n);
    for (const c of T.canyons) {
      let ok = false;
      for (let k = 0; k < 400 && !ok; k++) {
        const ang = 15 + rnd() * 50, ch = 0.4 + rnd() * 0.6, open0 = rnd() < 0.5;
        const tg = []; let tt = 0; for (let i = 0; i < 8; i++) { tt += 0.1 + rnd() * 1.5; tg.push(tt); }
        const { g, ev } = leap(T, c.left, ang, ch, c.left.x1 - 20);
        fly(g, T, ev, (gg, t) => {
          let open = open0; for (const x of tg) if (t > x) open = !open;
          const gy = T.groundAt(gg.cx, gg.cy, gg.cy - 200);
          const low = t > 0.4 && gg.vy < 0 && typeof gy === 'number' && gg.cy - gy < 150;
          return { sy: low && gg.cy - gy < 70 ? -1 : open ? 1 : -1, sx: low ? Math.max(-1, Math.min(1, gg.th * 3)) : 0 };
        });
        ok = !g.dead && !g.stranded && g.state !== 'tumble' && T.platformAt(g.x, g.y) && g.x >= c.right.x0 - 5;
      }
      assert.ok(ok, `level ${n}: canyon at ${Math.round(c.x0)}`);
    }
  }
});

test('the canyon floor strands him; a hard enough landing kills him', () => {
  const T = generate(TERRAIN, levelParams(4, 3)); // a deep canyon
  const c = T.canyons[0];
  let x = (c.x0 + c.x1) / 2;
  while (Math.abs(T.slopeAt(x)) > 0.15 || Math.abs(T.slopeAt(x + 20)) > 0.15 || Math.abs(T.slopeAt(x - 20)) > 0.15) x += 7;
  const y = T.surfaceY(x);
  const drop = (vy) => {
    const g = createGoat(T);
    g.home = c.left;
    g.state = 'air'; g.air = { y0: y + 500, x0: x, top: y + 500, t: 1, spin: 0, glide: 0 };
    g.cx = x; g.cy = y + 60; g.vx = 0; g.vy = vy; g.th = 0; g.s = -1;
    const ev = run(g, T, I({ sy: -1 }), 2);
    return { g, ev };
  };
  const soft = drop(-300);
  assert.ok(soft.g.stranded && !soft.g.dead);
  const hard = drop(-2500);
  assert.ok(hard.g.dead);
  assert.ok(hard.ev.some((e) => e.type === 'splat'));
  respawn(hard.g, T);
  assert.equal(hard.g.state, 'stand');
  assert.ok(!hard.g.dead);
  assert.equal(T.platformAt(hard.g.x, hard.g.y).p, c.left);
});

test('the same inputs always give the same flight', () => {
  const T = level(2);
  const once = () => {
    const { g, ev } = leap(T, T.canyons[0].left, 35, 0.8);
    fly(g, T, ev, (gg, t) => ({ sy: t < 1.2 ? 1 : -0.3, sx: t > 2 ? 0.2 : 0 }));
    return [g.x, g.y, g.cx, g.cy, g.state, ev.length];
  };
  assert.deepEqual(once(), once());
});

test('walking stops at a ledge\'s edges: he never walks down or up the rock', () => {
  const T = level(2);
  const p = T.platforms[0];
  const g = createGoat(T);
  run(g, T, I({ right: 1 }), 8);
  assert.notEqual(g.state, 'air');
  assert.equal(T.platformAt(g.x, g.y).p, p);
  assert.ok(g.x > p.x1 - 20);
  run(g, T, I({ left: 1 }), 3);
  assert.ok(g.x < p.x1 - 150, 'walks back from the edge');
  run(g, T, I({ left: 1 }), 20);
  assert.equal(T.platformAt(g.x, g.y).p, p);
  assert.ok(g.x < p.x0 + 20);
  // down in a canyon he can't walk at all
  const c = T.canyons[0];
  const x = (c.x0 + c.x1) / 2;
  const h = createGoat(T);
  h.x = x; h.y = T.surfaceY(x); h.slope = 0;
  run(h, T, I({ left: 1 }), 2);
  assert.ok(Math.abs(h.x - x) < 1);
});

test('rocking about on a slope, he gets up or is stranded, never stuck tumbling', () => {
  const T = level(3);
  const c = T.canyons[0];
  for (let k = 0; k < 6; k++) {
    const x = c.x0 + 80 + k * 60;
    const g = createGoat(T);
    g.home = c.left;
    g.state = 'tumble'; g.tumbleTop = c.floor + 2000; g.tumbleT = 0; g.still = 0;
    g.cx = x; g.cy = T.surfaceY(x) + 20; g.vx = -50; g.vy = 0; g.om = 2;
    run(g, T, I({ left: 1, sx: -1 }), 12);
    assert.ok(g.dead || g.stranded || g.state === 'stand' || g.state === 'walk', `${g.state} at ${Math.round(x - c.x0)}`);
    if (!g.dead) assert.notEqual(g.state, 'tumble');
  }
});

test('Bomb Pulls: dive through a swirl and pull up for the rocket; dive into the rock and there\'s a crater', async () => {
  const { generate } = await import('../src/sim/terrain.js');
  const { createGoat, stepGoat } = await import('../src/sim/goat.js');
  const { TERRAIN, GOAT, TICK, levelParams } = await import('../src/config.js');
  const T = generate(TERRAIN, levelParams(2, 1), 1);
  const G = T.gusts[0];
  const drop = (x, y) => {
    const g = createGoat(T);
    g.bombs = true; g.state = 'air'; g.cx = x; g.cy = y; g.vx = 0; g.vy = -200; g.th = -Math.PI / 2; g.s = -1; g.om = 0;
    g.air = { y0: y, x0: x, top: y, t: 0, spin: 0, glide: 0, lift: 0 };
    return g;
  };
  // into the swirl, then pull: spin his nose round to point up
  let g = drop(G.x, G.y + G.h * 0.8 + 300), seen = new Set(), pulled = false;
  for (let i = 0; i < 120 * 6 && !seen.has('bombPull') && !g.dead; i++) {
    const ev = [];
    const inSwirl = g.bomb && g.bomb.heat > 0.6 && g.cy < G.y + G.h * 0.2;
    if (inSwirl) pulled = true;
    stepGoat(g, { sx: pulled ? -1 : 0, sy: pulled ? 0 : -1, jump: false, jumpPressed: false }, T, GOAT, TICK, ev);
    for (const e of ev) seen.add(e.type);
  }
  for (const t of ['bombDive', 'bombPullStart', 'bombPull']) assert.ok(seen.has(t), `no ${t}: ${[...seen]}`);
  assert.ok(g.vy > 1000, 'off he shoots, upwards');
  // and straight down onto a ledge, out of any swirl: a crater
  const p = T.platforms[2];
  g = drop((p.x0 + p.x1) / 2, p.y + 1400); seen = new Set();
  for (let i = 0; i < 120 * 6 && !g.dead; i++) {
    const ev = [];
    stepGoat(g, { sx: 0, sy: -1, jump: false, jumpPressed: false }, T, GOAT, TICK, ev);
    for (const e of ev) seen.add(e.type);
  }
  assert.ok(seen.has('crater'), `no crater: ${[...seen]}`);
  assert.ok(g.dead && g.skeleton);
  // pull up when he's only halfway down the swirl, or start the dive halfway down it: no rocket
  const tryPull = (y0, pullAt) => {
    const g = drop(G.x, y0), seen = new Set(); let pulled = false;
    for (let i = 0; i < 120 * 6 && !seen.has('bombPull') && !seen.has('bombMiss') && !g.dead; i++) {
      const ev = [];
      if (g.bomb && g.bomb.heat > 0.6 && g.cy < pullAt) pulled = true;
      stepGoat(g, { sx: pulled ? -1 : 0, sy: pulled ? 0 : -1, jump: false, jumpPressed: false }, T, GOAT, TICK, ev);
      for (const e of ev) seen.add(e.type === 'bombMiss' ? 'miss:' + e.why : e.type);
    }
    return seen;
  };
  assert.ok(tryPull(G.y + G.h * 0.8 + 300, G.y + G.h * 0.4).has('miss:early'), 'pulled up too soon');
  { const s = tryPull(G.y, G.y); assert.ok(s.has('miss:short'), 'too short a dive: ' + [...s]); }
});
