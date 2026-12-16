import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate } from '../src/sim/terrain.js';
import { TERRAIN, GOAT, LEVEL_COUNT, levelParams } from '../src/config.js';

const level = (n, T = TERRAIN) => generate(T, levelParams(n));

test('a level is built from the seed and the level alone', () => {
  const a = level(3), b = level(3);
  assert.deepEqual(a.platforms, b.platforms);
  assert.deepEqual(a.gusts, b.gusts);
  assert.equal(a.sample(1234, 3000), b.sample(1234, 3000));
  assert.notDeepEqual(level(4).platforms, a.platforms);
  assert.notDeepEqual(level(3, { ...TERRAIN, seed: 2 }).platforms, a.platforms);
});

test('he starts on the summit, and the flag is on the last top', () => {
  for (let n = 1; n <= LEVEL_COUNT; n++) {
    const T = level(n);
    assert.equal(T.platforms[0].kind, 'summit');
    assert.equal(T.start.platform, T.platforms[0]);
    assert.ok(T.platforms.every((p) => p.y <= T.start.y + 1e-6 || p.kind === 'finish' || p.group > 0), `level ${n}: the first group is no higher than the summit`);
    assert.equal(T.finish.kind, 'finish');
    assert.ok(T.flagX > T.finish.x0 && T.flagX < T.finish.x1);
  }
});

test('the tops are flat ground to stand on, in order, with gaps between', () => {
  for (const n of [1, 5, 10]) {
    const T = level(n);
    for (let i = 0; i < T.platforms.length; i++) {
      const p = T.platforms[i];
      const x = (p.x0 + p.x1) / 2;
      assert.ok(Math.abs(T.surfaceY(x) - p.y) < 6, `level ${n} top ${i}: ground at its height`);
      assert.ok(T.platformAt(x, p.y), `level ${n} top ${i}: platformAt finds it`);
      if (i) assert.ok(p.x0 >= T.platforms[i - 1].x1 - 1e-6, `level ${n} top ${i}: after the one before`);
    }
  }
});

test('levels get harder: more spikes, wider canyons, fewer swirls for their width', () => {
  const stats = [1, LEVEL_COUNT].map((n) => {
    const T = level(n);
    const width = T.canyons.reduce((s, c) => s + c.x1 - c.x0, 0);
    return { spikes: T.platforms.length, canyons: T.canyons.length, width: width / T.canyons.length, density: T.gusts.length / width };
  });
  assert.ok(stats[1].spikes > stats[0].spikes);
  assert.ok(stats[1].canyons > stats[0].canyons);
  assert.ok(stats[1].width > stats[0].width);
  assert.ok(stats[1].density < stats[0].density);
});

test('every canyon has swirls, blowing up, the last by the far wall', () => {
  for (let n = 1; n <= LEVEL_COUNT; n++) {
    const T = level(n);
    for (const c of T.canyons) {
      const g = T.gusts.filter((s) => s.x > c.x0 && s.x < c.x1);
      assert.ok(g.length >= 1, `level ${n}: a canyon with no swirls`);
      for (const s of g) {
        assert.ok(s.dy > 0.9, 'blowing upwards');
        const [, wy] = T.windAt(s.x, s.y);
        assert.ok(wy > s.strength * 0.8, 'strongest at its heart');
        assert.ok(T.sample(s.x, s.y) < 0, 'its heart is in the open air');
      }
      const last = g[g.length - 1];
      assert.ok(c.x1 - last.x < last.r * 1.5, 'the last is close to the far wall');
    }
    assert.deepEqual(T.windAt(T.start.x, T.start.y + 50), [0, 0], 'no wind on the summit');
  }
});

test('neighbouring spikes are within a jump', () => {
  const range = (dy) => {
    // the furthest a full-power jump reaches, landing dy higher
    let best = 0;
    for (let a = 5; a < 90; a += 1) {
      const vx = GOAT.jumpMax * Math.cos((a * Math.PI) / 180), vy = GOAT.jumpMax * Math.sin((a * Math.PI) / 180);
      const disc = vy * vy - 2 * GOAT.gravity * dy;
      if (disc < 0) continue;
      best = Math.max(best, (vx * (vy + Math.sqrt(disc))) / GOAT.gravity);
    }
    return best;
  };
  for (let n = 1; n <= LEVEL_COUNT; n++) {
    const T = level(n);
    const P = T.platforms;
    for (let i = 1; i < P.length; i++) {
      if (T.canyons.some((c) => c.right === P[i])) continue;
      const gap = P[i].x0 - P[i - 1].x1, dy = P[i].y - P[i - 1].y;
      assert.ok(gap + 30 < range(dy) * 0.8, `level ${n}: gap ${Math.round(gap)} up ${Math.round(dy)} too far`);
    }
  }
});

test('the cracks between spikes are deep, and the canyons deeper', () => {
  const T = level(5);
  const P = T.platforms;
  for (let i = 1; i < P.length; i++) {
    const c = T.canyons.find((q) => q.right === P[i]);
    const mid = (P[i - 1].x1 + P[i].x0) / 2;
    const depth = Math.min(P[i - 1].y, P[i].y) - T.surfaceY(mid);
    assert.ok(depth > (c ? 1000 : 150), `between ${i - 1} and ${i}: only ${Math.round(depth)} deep`);
  }
});
