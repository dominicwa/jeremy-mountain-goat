import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate } from '../src/sim/terrain.js';
import { createGoat, stepGoat } from '../src/sim/goat.js';
import { birdAt } from '../src/sim/hazards.js';
import { TERRAIN, GOAT, TICK, levelParams, difficulty } from '../src/config.js';
import { CHAPTERS, CHAPTER_COUNT, LEVELS_PER_CHAPTER, hasHazard } from '../src/chapters.js';

const build = (c, n) => {
  const ch = CHAPTERS[c - 1];
  const hazards = {};
  for (const k of Object.keys(ch.hazards)) if (hasHazard(ch, k, n)) hazards[k] = true;
  return generate({ ...TERRAIN, ...ch.terrain, style: ch.style, hazards }, levelParams(n, c));
};

test('eight chapters of eight levels, ending on Everest', () => {
  assert.equal(CHAPTER_COUNT, 8);
  assert.equal(LEVELS_PER_CHAPTER, 8);
  assert.equal(CHAPTERS.at(-1).id, 'everest');
  assert.equal(new Set(CHAPTERS.map((c) => c.id)).size, 8);
});

test('difficulty climbs through each chapter and from chapter to chapter', () => {
  for (let c = 1; c <= CHAPTER_COUNT; c++) {
    for (let n = 2; n <= 8; n++) assert.ok(difficulty(n, c) > difficulty(n - 1, c));
    if (c > 1) assert.ok(difficulty(1, c) > difficulty(1, c - 1));
  }
  assert.equal(difficulty(1, 1), 0);
  assert.equal(difficulty(8, 8), 1);
  // every level of every chapter is a different mountain
  const a = build(1, 3), b = build(2, 3);
  assert.notDeepEqual(a.platforms.map((p) => p.x0), b.platforms.map((p) => p.x0));
});

test('every chapter builds all its levels, each one the same every time', () => {
  for (let c = 1; c <= CHAPTER_COUNT; c++) {
    for (const n of [1, 8]) {
      const T = build(c, n), U = build(c, n);
      assert.ok(T.platforms.length > 4, `chapter ${c} level ${n}`);
      assert.deepEqual(T.platforms.map((p) => p.y), U.platforms.map((p) => p.y));
    }
  }
});

test('birds come only where a chapter brings them, and one in the way knocks him off course', () => {
  assert.equal(build(1, 8).birds.length, 0);
  assert.equal(build(2, 2).birds.length, 0); // the Rockies' eagles come from level 3
  const T = build(2, 5);
  assert.ok(T.birds.length >= T.canyons.length);
  // fly him straight at where the first bird will be
  const b = T.birds[0], g = createGoat(T);
  g.state = 'air'; g.time = 10;
  const p = birdAt(b, g.time + TICK);
  g.cx = p.x - 10; g.cy = p.y; g.x = g.cx; g.y = g.cy; g.vx = 300; g.vy = 0;
  const ev = [];
  stepGoat(g, { left: 0, right: 0, jump: false, jumpPressed: false, sx: 0, sy: 0 }, T, GOAT, TICK, ev);
  assert.ok(ev.some((e) => e.type === 'bird' && e.kind === 'eagle'), JSON.stringify(ev));
  assert.ok(g.vx < 300);
});
