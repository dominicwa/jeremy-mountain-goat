// Seeded randomness, so a seed always builds the same mountains.

/** A fast seeded generator returning numbers in [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A hash of an integer (and a seed) into [0, 1). */
export function hash(i, seed) {
  let h = Math.imul(i | 0, 374761393) ^ Math.imul((seed | 0) + 0x27d4eb2d, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth 1D value noise in [0, 1]. */
export function noise1(x, seed) {
  const i = Math.floor(x), t = x - i, s = t * t * (3 - 2 * t);
  const a = hash(i, seed), b = hash(i + 1, seed);
  return a + (b - a) * s;
}

/** Smooth 2D value noise in [0, 1]. */
export function noise2(x, y, seed) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
  const h = (a, b) => hash(Math.imul(a, 73856093) ^ Math.imul(b, 19349663), seed);
  const a = h(i, j), b = h(i + 1, j), c = h(i, j + 1), d = h(i + 1, j + 1);
  return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv;
}
