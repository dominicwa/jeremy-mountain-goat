// The animals on the summit where each level starts, and what they do to Jeremy if he hangs
// about: bears and snow leopards charge and maul him, others butt him off his feet (and
// maybe off the mountain), and cows amble about grazing and, if one wanders near him, turn
// their back, cock a leg and spray him from the udder. Stepped by the clock alone, from the
// level's layout, so they always do the same for the same play.
import { ANIMALS } from '../config.js';
import { hash } from './rng.js';

/** What each kind does: charge (kills), bump (knocks him flying) or milk (only messy). */
export const ACTS = { bear: 'charge', leopard: 'charge', cow: 'milk', moose: 'bump', llama: 'bump', camel: 'bump', monkey: 'bump', penguin: 'bump', yak: 'bump' };

/**
 * The animals for a level: kinds is the chapter's list for this level, d its difficulty
 * (0 to 1), which makes them quicker off the mark.
 */
export function createAnimals(T, kinds, d = 0) {
  const s = T.platforms[0];
  return kinds.map((kind, i) => {
    // they all start at the back of the summit, away from him
    const x = s.x0 + 50 + i * 90;
    return { kind, act: ACTS[kind] || 'bump', home: x, x, dir: 1, state: 'idle', t: 0, wait: (ACTS[kind] === 'charge' ? ANIMALS.chargeDelay : ANIMALS.bumpDelay) * (1 - 0.5 * d) + i * 1.5, cool: 0, p: s, d, seed: (T.seed | 0) * 31 + i * 7, n: 0, to: x, leg: 0 };
  });
}

/** Back where they started (when he starts again from the summit). */
export function resetAnimals(A) {
  for (const a of A) { a.x = a.home; a.dir = 1; a.state = 'idle'; a.t = 0; a.cool = 0; a.n = 0; a.to = a.home; a.leg = 0; }
}

const onTop = (g, p) => (g.state === 'stand' || g.state === 'walk' || g.state === 'wobble' || g.state === 'busk' || g.state === 'ladder') && g.home === p && Math.abs(g.y - p.y) < 30;

/** One tick: dt seconds. kill(why) ends him; knock(vx, vy) throws him. */
export function stepAnimals(A, g, T, dt, ev, kill, knock) {
  for (const a of A) {
    a.t += dt;
    a.cool = Math.max(0, a.cool - dt);
    const p = a.p, here = onTop(g, p) && !g.dead;
    const dx = g.x - a.x;
    if (a.act === 'charge') {
      if (a.state === 'idle' && here && a.t > a.wait - ANIMALS.roarWarning) { a.state = 'growl'; ev.push({ type: 'roar', kind: a.kind, x: a.x, y: p.y }); }
      if (a.state === 'growl' && a.t > a.wait) a.state = 'charge';
      if (a.state === 'charge') {
        if (!here) { a.state = 'idle'; a.t = 0; ev.push({ type: 'roar', kind: a.kind, x: a.x, y: p.y, angry: true }); continue; }
        a.dir = Math.sign(dx) || 1;
        a.x += a.dir * ANIMALS.chargeSpeed * (1 + 0.5 * a.d) * dt;
        if (Math.abs(g.x - a.x) < ANIMALS.reach) { ev.push({ type: 'maul', kind: a.kind, x: g.x, y: g.y }); a.state = 'feast'; kill(a.kind); }
      }
    } else if (a.act === 'bump') {
      if (a.state === 'idle' && here && a.t > a.wait && a.cool <= 0) a.state = 'trot';
      if (a.state === 'trot') {
        if (!here) { a.state = 'idle'; continue; }
        a.dir = Math.sign(dx) || 1;
        a.x += a.dir * ANIMALS.bumpSpeed * dt;
        if (Math.abs(g.x - a.x) < ANIMALS.reach) {
          ev.push({ type: 'butt', kind: a.kind, x: g.x, y: g.y });
          knock(a.dir * ANIMALS.knock[0], ANIMALS.knock[1]);
          a.state = 'idle'; a.cool = ANIMALS.bumpAgain; a.t = 0;
        }
      } else a.x += (a.home - a.x) * Math.min(1, dt * 0.5);
    } else if (a.act === 'milk') stepCow(a, g, p, dt, ev, here, dx);
    a.x = Math.max(p.x0 + 10, Math.min(p.x1 - 10, a.x));
  }
}

/** A cow: grazes, ambles somewhere else on the summit, grazes again. If one wanders near him,
 *  it turns its back, cocks a hind leg and sprays him from the udder, then wanders off. */
function stepCow(a, g, p, dt, ev, here, dx) {
  const rnd = () => hash(a.n++, a.seed);
  const near = here && Math.abs(dx) < ANIMALS.milkRange;
  if (a.state === 'idle') { a.state = 'graze'; a.t = 0; a.wait = ANIMALS.cowGraze[0] + rnd() * (ANIMALS.cowGraze[1] - ANIMALS.cowGraze[0]); }
  if ((a.state === 'graze' || a.state === 'walk') && near && a.cool <= 0) {
    a.state = 'aim'; a.t = 0;
    a.dir = -(Math.sign(dx) || 1); // its back to him
  }
  switch (a.state) {
    case 'graze':
      if (a.t > a.wait) { a.state = 'walk'; a.to = p.x0 + 30 + rnd() * (p.x1 - p.x0 - 60); a.dir = Math.sign(a.to - a.x) || 1; }
      break;
    case 'walk':
      a.x += a.dir * ANIMALS.cowWalk * dt;
      if ((a.to - a.x) * a.dir <= 0) { a.state = 'graze'; a.t = 0; a.wait = ANIMALS.cowGraze[0] + rnd() * (ANIMALS.cowGraze[1] - ANIMALS.cowGraze[0]); }
      break;
    case 'aim':
      a.leg = Math.min(1, a.t / ANIMALS.cowAim);
      if (a.t > ANIMALS.cowAim) { a.state = 'spray'; a.t = 0; }
      break;
    case 'spray':
      a.leg = 1;
      // from the udder, backwards, at him
      if (here) a.dir = -(Math.sign(dx) || a.dir);
      if (a.t % 0.1 < dt) ev.push({ type: 'milk', x: a.x - a.dir * 2, y: p.y + 13, dir: -a.dir, dist: Math.abs(dx) });
      if (a.t > ANIMALS.cowSpray) {
        a.state = 'walk'; a.t = 0; a.cool = ANIMALS.cowRest; a.leg = 0;
        // off it goes, away from him
        a.to = Math.max(p.x0 + 30, Math.min(p.x1 - 30, a.x + a.dir * (120 + rnd() * 120)));
        a.dir = Math.sign(a.to - a.x) || a.dir;
      }
      break;
  }
}
