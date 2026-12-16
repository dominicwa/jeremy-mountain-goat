// Things in the air that knock Jeremy about: eagles (and condors) patrolling the canyons.
// Built from the level's own random numbers, and moved by the clock alone, so a level always
// has the same birds in the same places at the same times.

/**
 * The birds for a level. kinds: which there are ({ eagle: true, condor: true }); d: the
 * level's difficulty (0 to 1), which brings more of them, faster.
 */
export function makeBirds(canyons, kinds, d, R) {
  const birds = [];
  for (const kind of ['eagle', 'condor']) {
    if (!kinds[kind]) continue;
    for (const c of canyons) {
      const n = d > 0.6 ? 2 : 1;
      const rim = Math.min(c.left.y, c.right.y);
      for (let i = 0; i < n; i++) {
        const w = c.x1 - c.x0;
        birds.push({
          kind,
          cx: c.x0 + w * R(0.3, 0.7), cy: rim - R(150, 450),
          rx: w * R(0.2, 0.35), ry: R(60, 160),
          speed: (kind === 'condor' ? 0.35 : 0.5) * (0.8 + 0.6 * d) * R(0.85, 1.15),
          phase: R(0, Math.PI * 2),
          size: kind === 'condor' ? 3.6 : 3.2,
        });
      }
    }
  }
  return birds;
}

/** Where bird b is at time t: { x, y, vx, vy }. A lazy figure of eight. */
export function birdAt(b, t) {
  const a = b.phase + t * b.speed;
  const x = b.cx + b.rx * Math.sin(a), y = b.cy + b.ry * Math.sin(2 * a) * 0.5;
  const vx = b.rx * b.speed * Math.cos(a), vy = b.ry * b.speed * Math.cos(2 * a);
  return { x, y, vx, vy };
}
