// The power-ups: what they're called, what the choice card says, and how each is used.
// Every SCORE.powerEvery points the player picks one of three, drawn from the core list, with a
// chance (SCORE.rareChance) that one of the three is a rare instead. What they do to Jeremy is in
// src/sim/powers.js.
//
//   use   'now': happens as soon as it's picked; 'held': kept, and used with the Power button
//   when  for held ones: where it can be used ('air': flying or tumbling, 'ledge': standing,
//         'any': either)
//   keeps for held ones: 'once' (gone when used), 'stage' (until the level ends, or it's lost)

export const POWERUPS = {
  life: { name: 'Extra Life', blurb: 'One more go. Best when you\'re running low.', use: 'now' },
  chute: { name: 'Parachute', short: 'Chute', blurb: 'When all hope is lost, float down safely and start again without losing a life.', use: 'held', when: 'air', keeps: 'once' },
  poop: { name: 'Poopy Pill', short: 'Pill', blurb: 'A violent poop that boosts him upwards. Just enough to reach a ledge at the last moment. Ready again a second later, until the end of the level. Somersault on one for a Poopy Loopy.', use: 'held', when: 'air', keeps: 'stage' },
  rocket: { name: 'Rainbow Rocket', short: 'Rocket', blurb: 'Ride it, steering with left and right: the longer the flight, the bigger the Rainbow score. Jump to hop off. Loop it and land back on it for double. Crash it and you\'re covered in rainbow powder.', use: 'held', when: 'any', keeps: 'stage' },
  ladder: { name: 'Ladder', blurb: 'Stand on a ledge and put it out to the next one. Press again to stop it as it turns green: too short or too long, and it falls and is lost. Some go out fast: harder to stop, but worth far more.', use: 'held', when: 'ledge', keeps: 'lost' },
  tadpoles: { name: 'Jar of Tadpoles', short: 'Tadpoles', blurb: 'He gulps them down: frog legs and a tongue to his knees. Jumps four times as strong, but half the balance, and he trips on that tongue. Until the end of the level.', use: 'held', when: 'ledge', keeps: 'once' },
  shaver: { name: 'Electric Shaver', blurb: 'Off comes his fur (not the beard). His bare pink skin flies like a kite: longer glides and wilder loops. Until the end of the level.', use: 'now', rare: true },
  mum: { name: "Photo of Jeremy's Mum", short: 'Mum', blurb: 'He takes a look at Mum. Love hearts all round, and every wind is a heart wind that carries him up and on: no falling through. Collect all five photos. Until the end of the level.', use: 'held', when: 'any', keeps: 'once', rare: true },
  bajo: { name: 'Bajo Sexto', blurb: 'He plays a tune on two legs. The hat lifts him twice as hard on the wind, and the notes cushion three falls. Or on a ledge, press up to lay the notes out in an arc and Jump: a giant bajo smacks him along it. Until the end of the level.', use: 'held', when: 'ledge', keeps: 'once', rare: true },
};

export const CORE = Object.keys(POWERUPS).filter((k) => !POWERUPS[k].rare);
export const RARE = Object.keys(POWERUPS).filter((k) => POWERUPS[k].rare);

/**
 * Three to choose from: different core ones, and with chance `rare`, one of them swapped for a
 * rare. An extra life is only offered when lives are running low, and none he's holding
 * already (`have`) is offered again. rnd: () => 0..1.
 */
export function offer(rnd, rare, lives, livesLow = 2, have = []) {
  const pool = CORE.filter((k) => (k !== 'life' || lives <= livesLow) && !have.includes(k));
  const out = [];
  while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  const rares = RARE.filter((k) => !have.includes(k));
  if (rares.length && rnd() < rare) out[Math.floor(rnd() * out.length)] = rares[Math.floor(rnd() * rares.length)];
  return out;
}
