import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate } from '../src/sim/terrain.js';
import { createGoat, stepGoat } from '../src/sim/goat.js';
import { usePower, stopLadder, ladderZone } from '../src/sim/powers.js';
import { TERRAIN, GOAT, TICK, POWER, levelParams } from '../src/config.js';

const idle = { sx: 0, sy: 0, jump: false, jumpPressed: false, walk: 0 };
const level = (n = 4, c = 2) => generate(TERRAIN, levelParams(n, c), c);

test('a parachute down into a canyon: the helicopter carries him back to his ledge', () => {
  const T = level();
  const cy = T.canyons[0];
  const g = createGoat(T);
  const home = cy.left;
  g.home = home;
  // over the middle of the canyon, under a parachute
  g.state = 'air'; g.cx = (cy.x0 + cy.x1) / 2; g.cy = cy.floor + 400; g.vx = 0; g.vy = 0;
  assert.ok(usePower(g, 'chute', T, GOAT, []));
  const seen = new Set();
  let ev = [];
  for (let i = 0; i < 120 * 90 && !seen.has('rescued'); i++) {
    ev = [];
    stepGoat(g, idle, T, GOAT, TICK, ev);
    for (const e of ev) seen.add(e.type);
  }
  for (const t of ['heli', 'heliRope', 'heliLift', 'rescued']) assert.ok(seen.has(t), `no ${t}: ${[...seen]}`);
  assert.equal(g.state, 'stand');
  assert.ok(g.x >= home.x0 && g.x <= home.x1, 'set down on the ledge he jumped from');
  assert.ok(Math.abs(g.y - home.y) < 20);
  // and off it flies
  for (let i = 0; i < 120 * 6; i++) stepGoat(g, idle, T, GOAT, TICK, []);
  assert.equal(g.heli, null);
});

test('a parachute onto a top: he stays there', () => {
  const T = level();
  const p = T.platforms[3];
  const g = createGoat(T);
  g.home = T.platforms[0];
  g.state = 'air'; g.cx = (p.x0 + p.x1) / 2; g.cy = p.y + 300; g.vx = 0; g.vy = 0;
  usePower(g, 'chute', T, GOAT, []);
  for (let i = 0; i < 120 * 10 && g.state === 'chute'; i++) stepGoat(g, idle, T, GOAT, TICK, []);
  assert.ok(g.state === 'walk' || g.state === 'stand', g.state);
  assert.equal(g.home, p);
  assert.ok(!g.heli);
});

function ladderOut(T) {
  const g = createGoat(T);
  // stand him at the right end of the first ledge, facing the next
  const p = T.platforms.find((q, i) => i > 0 && T.platforms[i + 1] && T.platforms[i + 1].x0 - q.x1 < 200);
  g.state = 'stand'; g.x = p.x1 - 10; g.y = p.y; g.facing = 1; g.home = p;
  assert.ok(usePower(g, 'ladder', T, GOAT, []), 'no ladder');
  return g;
}

test('a ladder stopped on green reaches; too soon or too late it falls', () => {
  const T = level(1, 1);
  const runTo = (g, zone) => { for (let i = 0; i < 120 * 10 && ladderZone(g.ladder) !== zone; i++) stepGoat(g, idle, T, GOAT, TICK, []); };
  let g = ladderOut(T);
  assert.ok(g.ladder.ok);
  runTo(g, 'green');
  stopLadder(g, []);
  assert.equal(g.ladder.phase, 'cross');
  g = ladderOut(T);
  for (let i = 0; i < 20; i++) stepGoat(g, idle, T, GOAT, TICK, []);
  assert.equal(ladderZone(g.ladder), 'red');
  stopLadder(g, []);
  assert.equal(g.ladder.phase, 'fall');
  g = ladderOut(T);
  runTo(g, 'over');
  stopLadder(g, []);
  assert.equal(g.ladder.phase, 'fall'); assert.ok(g.ladder.broke);
  // left to go on, it snaps by itself
  g = ladderOut(T);
  const ev = [];
  for (let i = 0; i < 120 * 10 && g.ladder && g.ladder.phase === 'out'; i++) stepGoat(g, idle, T, GOAT, TICK, ev);
  assert.ok(ev.some((e) => e.type === 'ladderFall' && e.broke));
  // orange fails about a third of the time, yellow a sixth
  assert.equal(POWER.ladderFail.orange, 1 / 3); assert.equal(POWER.ladderFail.yellow, 1 / 6);
});

test('the jar of tadpoles: gulped down, then frog legs and jumps four times as high', () => {
  const T = level(1, 1);
  const g = createGoat(T);
  const ev = [];
  assert.ok(usePower(g, 'tadpoles', T, GOAT, ev));
  assert.equal(g.state, 'drink');
  for (let i = 0; i < 120 * (POWER.drinkTime + 0.1); i++) {
    stepGoat(g, idle, T, GOAT, TICK, ev);
    assert.ok(Number.isFinite(g.cx) && Number.isFinite(g.cy) && Number.isFinite(g.th), 'his body stays somewhere while he drinks');
  }
  assert.ok(g.frog && g.state === 'stand' && ev.some((e) => e.type === 'frog'));
  // a full jump: twice as fast as a goat's
  g.aim = Math.PI / 2;
  stepGoat(g, { ...idle, jump: true, jumpPressed: true }, T, GOAT, TICK, []);
  for (let i = 0; i < 120 * GOAT.chargeTime + 2; i++) stepGoat(g, { ...idle, jump: true }, T, GOAT, TICK, []);
  stepGoat(g, idle, T, GOAT, TICK, []);
  assert.equal(g.state, 'air');
  assert.ok(Math.abs(Math.hypot(g.vx, g.vy) - GOAT.jumpMax * POWER.frogJump) < GOAT.jumpMax * 0.1, Math.hypot(g.vx, g.vy));
});

test('frog legs: by an edge, he trips on his tongue and teeters', () => {
  const T = level(1, 1);
  const g = createGoat(T);
  const p = T.platforms[0];
  g.frog = true; g.state = 'stand'; g.x = p.x1 - 10; g.y = p.y; g.home = p;
  let teetered = false;
  for (let i = 0; i < 120 * 120 && !teetered; i++) {
    const ev = [];
    stepGoat(g, idle, T, GOAT, TICK, ev);
    if (ev.some((e) => e.type === 'trip')) teetered = g.state === 'wobble';
    if (g.state !== 'stand' && g.state !== 'walk' && g.state !== 'wobble') break;
    if (g.state === 'wobble') g.state = 'stand';
    g.x = p.x1 - 10;
  }
  assert.ok(teetered, 'never tripped into a teeter');
});

test("Mum's photo: the heart winds carry him up and on, with no falling through", () => {
  const T = level(4, 2);
  const s = T.gusts[0];
  const g = createGoat(T);
  usePower(g, 'mum', T, GOAT, []);
  assert.ok(g.love);
  // falling hard, below the swirl
  g.state = 'tumble'; g.cx = s.x; g.cy = s.y - s.h * 1.5; g.vx = 0; g.vy = -900; g.tumbleTop = g.cy;
  const x0 = g.cx;
  let lowest = g.cy;
  for (let i = 0; i < 120 * 1.5; i++) { stepGoat(g, idle, T, GOAT, TICK, []); lowest = Math.min(lowest, g.cy); }
  assert.ok(g.vy > 0 || g.state === 'stand' || g.state === 'walk', `still falling: ${g.vy}`);
  assert.ok(g.cx > x0, 'carried on');
  assert.ok(!g.dead);
});

test('walking onto the last summit finishes the level, once', () => {
  const T = level(1, 1);
  const g = createGoat(T);
  const f = T.finish;
  // stood just short of the finish's edge, as if he'd scrambled up, then walking on
  g.state = 'walk'; g.x = f.x0 + 2; g.y = f.y; g.home = f; g.walkTo = f.x0 + 120;
  let n = 0;
  for (let i = 0; i < 120 * 3; i++) { const ev = []; stepGoat(g, idle, T, GOAT, TICK, ev); n += ev.filter((e) => e.type === 'finish').length; }
  assert.equal(n, 1);
});

test('the giant bajo: smacked along the arc onto a ledge (a Musico Bono), or crashed and carried back', async () => {
  const { golfPath } = await import('../src/sim/powers.js');
  const { placeOnGround } = await import('../src/sim/goat.js');
  const T = level(2, 1);
  const p = T.platforms[1];
  const setUp = (arc) => {
    const g = createGoat(T);
    placeOnGround(g, T, (p.x0 + p.x1) / 2, p.y); g.home = p;
    g.notes = 3; g.aim = 40 * Math.PI / 180; g.arc = arc;
    return g;
  };
  const run = (arc, until) => {
    const g = setUp(arc), seen = new Set();
    const jump = { ...idle, jump: true, jumpPressed: true };
    for (let i = 0; i < 120 * 20 && !seen.has(until); i++) {
      const ev = [];
      stepGoat(g, i === 0 ? jump : idle, T, GOAT, TICK, ev);
      for (const e of ev) seen.add(e.type);
    }
    return { g, seen };
  };
  let land = null, crash = null;
  for (let a = 0.02; a <= 1; a += 0.02) {
    const P = golfPath(setUp(a), T);
    if (P.land && P.land !== p && !land) land = { a, P };
    if (P.end && !P.land && !crash) crash = { a, P };
  }
  assert.ok(land, 'some arc comes down on a ledge');
  const L = run(land.a, 'musico');
  for (const t of ['golfStart', 'golfHit', 'golfLand', 'musico']) assert.ok(L.seen.has(t), `no ${t}`);
  assert.equal(L.g.state, 'stand'); assert.equal(L.g.home, land.P.land); assert.equal(L.g.notes, 2);
  assert.ok(crash, 'some arc hits the rock');
  const C = run(crash.a, 'golfBack');
  for (const t of ['golfHit', 'golfCrash', 'golfScoop', 'golfBack']) assert.ok(C.seen.has(t), `no ${t}`);
  assert.equal(C.g.state, 'stand'); assert.ok(Math.abs(C.g.x - (p.x0 + p.x1) / 2) < 1, 'back where he started');
});
