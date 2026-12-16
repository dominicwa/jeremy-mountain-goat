import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TERRAIN, levelParams } from '../src/config.js';
import { generate } from '../src/sim/terrain.js';
import { createAnimals, stepAnimals } from '../src/sim/animals.js';

const level = () => generate(TERRAIN, levelParams(1, 1));
const goatAt = (T, x) => ({ state: 'stand', home: T.platforms[0], x, y: T.platforms[0].y, dead: false });

test('cows start away from Jeremy, and amble about grazing', () => {
  const T = level();
  const A = createAnimals(T, ['cow', 'cow'], 0);
  const g = goatAt(T, T.start.x);
  for (const a of A) assert.ok(T.start.x - a.x > 200, 'a cow starts right by him');
  const seen = new Set(), xs = new Set();
  for (let i = 0; i < 120 * 40; i++) { stepAnimals(A, g, T, 1 / 120, [], () => {}, () => {}); seen.add(A[0].state); xs.add(Math.round(A[0].x / 20)); }
  assert.ok(seen.has('graze') && seen.has('walk'), [...seen].join());
  assert.ok(xs.size > 3, 'it never went anywhere');
});

test('a cow that wanders near him turns its back, cocks a leg and sprays him', () => {
  const T = level();
  const A = createAnimals(T, ['cow'], 0);
  const g = goatAt(T, T.start.x);
  Object.assign(A[0], { x: g.x - 150, state: 'walk', to: g.x, dir: 1 });
  const ev = [];
  let sprayed = null;
  for (let i = 0; i < 120 * 20 && !sprayed; i++) {
    ev.length = 0;
    stepAnimals(A, g, T, 1 / 120, ev, () => {}, () => {});
    const m = ev.find((e) => e.type === 'milk');
    if (m) sprayed = { ...m, a: { ...A[0] } };
  }
  assert.ok(sprayed, 'no spray');
  assert.equal(sprayed.a.dir, -1, 'its back to him (he is to its right, so it faces left)');
  assert.equal(sprayed.a.leg, 1, 'its leg cocked');
  assert.equal(sprayed.dir, 1, 'the spray goes his way');
});

test('the same play makes the same cows', () => {
  const run = () => { const T = level(); const A = createAnimals(T, ['cow', 'cow'], 0); const g = goatAt(T, T.start.x); for (let i = 0; i < 3000; i++) stepAnimals(A, g, T, 1 / 120, [], () => {}, () => {}); return A.map((a) => [a.x, a.state]); };
  assert.deepEqual(run(), run());
});
