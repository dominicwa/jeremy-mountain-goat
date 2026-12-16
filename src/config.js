// Every number that shapes the game: the levels, Jeremy and the camera. The Tuning panel
// (src/ui/tuning.js) edits these objects live; level changes take effect when the level is
// rebuilt. Saved tuning only overrides the keys it holds.

/** The simulation steps at a fixed 120 Hz. */
export const TICK = 1 / 120;

/** World units are about 3 cm: Jeremy is about 45 long and 45 tall. */
export const UNITS_PER_M = 33;

export const LEVEL_COUNT = 8; // levels in each chapter

/** The mountains, whatever the level. */
export const TERRAIN = {
  seed: 1, // added to the level number, so each level is its own range
  summit: 4200, // the starting summit's height
  crevasse: 700, // how deep the cracks between spikes go
  wallSteep: 0.55, // the shape of the spikes' sides (lower is sheerer)
  wideChance: 0.12, // the chance a spike has a broad top, to walk along between jumps
  wideTop: 3.2, // how many times wider a broad top is
  roughness: 1, // rocky lumps on the sides
  treeline: 0.42, // trees grow below this fraction of the height
  snowline: 0.72, // snow lies above this fraction of the height
  trees: 0.6, // how thick the forests on the canyon floors are
};

/** How a level is built: the first level of the Alps uses EASY, the last on Everest HARD (see difficulty). */
export const EASY = {
  clusters: 2, // groups of spikes, with a canyon between each
  spikes: 3, // spikes in each group
  gap: 90, // edge to edge between neighbouring spikes
  gapJitter: 0.3,
  topWidth: 100, // how wide a spike's top is
  widthVary: 0.3, // how much spikes' tops differ in width
  topVary: 60, // how far each top can be up or down from the one before
  canyonWidth: 650,
  canyonDepth: 900,
  canyonRise: -150, // how much higher the far side of a canyon is, on average (negative: lower)
  canyonRiseVary: 200, // and how much that varies
  swirlSpacing: 420, // distance between wind swirls in a canyon (closer: more of them)
  swirlStrength: 1800, // the wind speed at a swirl's heart
  swirlRadius: 380,
  swirlDepth: 350, // how far below the canyon's rim the swirls sit
  swirlTall: 1.6, // how tall a swirl is for its width
  swirlWall: 0.9, // the last swirl's distance from the far wall, in swirl widths
};
export const HARD = {
  clusters: 5,
  spikes: 7,
  gap: 270,
  gapJitter: 0.45,
  topWidth: 42,
  widthVary: 0.45,
  topVary: 160,
  canyonWidth: 4200,
  canyonDepth: 2800,
  canyonRise: 200,
  canyonRiseVary: 300,
  swirlSpacing: 760,
  swirlStrength: 2000,
  swirlRadius: 300,
  swirlDepth: 600,
  swirlTall: 1.6,
  swirlWall: 0.9,
};

export const GOAT = {
  gravity: 1000,
  // standing, aiming and jumping
  aimRate: 75, // degrees a second the aim turns
  jumpMin: 260, // the slowest jump (a tap)
  jumpMax: 1000, // the fastest (held the whole charge)
  chargeTime: 1.1, // seconds of holding Jump to reach the fastest
  walkSpeed: 70, // walking along a ledge
  autoWalk: 170, // how far he'll walk by himself to safe footing after landing
  climbReach: 110, // how far below a ledge he can land and still scramble up
  scrambleTime: 1.5, // seconds scrambling at rock too steep before he hauls himself up onto the ledge
  edgeStop: 6, // walking along a ledge, he stops this far from its edge
  grabReach: 40, // how far out from a ledge's lip he can hook a leg over it
  edgeWobble: 20, // landing this close to an edge, he wobbles and rocks fall away
  tipPoint: 0.45, // leaning further than this towards the edge (0 to 1), he tips over unless saved
  tipRate: 2.2, // how fast a lean grows (or fades)
  tapPush: 0.16, // how far a tap of Jump pushes him back from the edge
  leanFromSpeed: 0.0015, // extra lean for each unit/s he lands moving towards the edge
  grabDepth: 45, // how far below a ledge's lip he can still hook his front legs over it
  haulTap: 0.3, // how far each tap of Jump hauls him up when hanging
  haulSlip: 0.15, // how fast he slips back, a second
  hangTime: 2.5, // seconds he can hang on
  safeFooting: 22, // he walks himself at least this far in from an edge
  // in the air
  airTurn: 4, // rad/s he can turn himself in the air (faster tucked, slower stretched)
  airTurnResponse: 8,
  glideLift: 0.0075,
  glideDrag: 0.0009, // stretched out, his legs and coat catch the air
  glideTrim: 12, // degrees nose-up a stretched-out glide settles at
  airDrag: 0.00035,
  birdReach: 30, // how close a bird has to be to hit him
  birdKnock: 420, // how hard it knocks him
  // landing and tumbling
  landSafe: 650, // speed into the ground he can take standing normally
  tuckBonus: 0.7, // tucked in, he can take this much more
  stretchPenalty: 0.45, // stretched out, this much less
  landDeath: 1.7, // this many times the safe speed is fatal
  landAngle: 65, // degrees off the slope he can land at
  tumbleHurt: 300,
  tumbleDeath: 1300,
  fatalFall: 380, // tumbling this far below a ledge is the end
  bounce: 0.25,
  recoverTime: 0.5,
  tumbleGiveUp: 3, // seconds rocking about on a slope before he gets up anyway
};

/** Bomb Pulls (a setting, off unless a player or a Pilot Server's port turns it on): curled up
 *  and nose down, he dives faster and faster and glows hot; pull up out of a wind swirl just in
 *  time and he rockets off; hit the ground like that and there's only a crater left. */
export const BOMB = {
  tuck: 0.85, // how curled up he has to be
  cone: 40, // and his nose within this many degrees of straight down
  accel: 2600, // then he speeds up this much a second, along his nose
  hot: 1700, // the speed at which he glows white hot
  pullHeat: 0.5, // hot enough to pull (of 1)
  wind: 350, // wind this strong is a wind swirl
  window: 0.35, // seconds after he leaves a swirl that a pull still counts
  depth: 0.8, // he has to dive through this much of the swirl's height (where he is in it)
  last: 0.1, // and level out (stop falling) in this last part of it, at the bottom
  pullTime: 1.1, // seconds he has, once he pulls, to get his nose pointing up
  swing: 9, // pulling out, how quickly his speed swings round to where his nose points
  pullDrag: 0.6, // and how much of it he loses
  up: 35, // his nose within this many degrees of straight up fires the rocket
  boost: 2300, // and off he goes at this speed
  burn: 1.4, // seconds of rocket
  crater: 0.55, // hitting the rock this hot leaves a crater
  score: 1000, // a Bomb Pull's points
};

/** Points, lives and power-ups. */
export const SCORE = {
  landing: 100, // landing on a top he hasn't stood on yet
  clean: 200, // landing there without a wobble or a hard bump
  combo: 0.5, // each clean landing in a row adds this much to the next one's points (×)
  comboMax: 5, // up to this many times
  closeCall: 150, // a clean landing only just clear of the edge
  roll: 500, // each full roll in the air, if he lands it (two rolls: twice that, each)
  bigAir: 250, // a long time in the air
  bigAirTime: 2.2, // seconds that counts as long
  glide: 8, // each metre of glide
  saved: 150, // tapping himself back from the brink, or hauling himself up
  timeBonus: 25, // each second under par
  par: 10, // seconds of par for each top on the way
  powerEvery: 10000, // a power-up to choose each time the score passes another of these
  rareChance: 0.2, // the chance one of the three on offer is a rare
  lives: 3, // lives at the start of a run
  livesMax: 9,
};

/** The animals on the summit (see src/sim/animals.js). */
export const ANIMALS = {
  chargeDelay: 9, // seconds standing about on the summit before a bear charges (less on harder levels)
  roarWarning: 2.5, // it roars this long before
  chargeSpeed: 230,
  bumpDelay: 6, // before a llama, camel and the like comes to butt him
  bumpSpeed: 70,
  bumpAgain: 5, // and again
  knock: [380, 300], // how hard a butt throws him
  reach: 28,
  milkRange: 90, // a cow this close turns its back on him and sprays
  cowWalk: 16, // how fast cows amble about the summit
  cowGraze: [2, 6], // seconds grazing between ambles
  cowAim: 0.7, // turning its back and cocking its leg
  cowSpray: 1.6, // seconds of spraying
  cowRest: 6, // before it sprays again
};

/** The power-ups. */
export const POWER = {
  chuteSink: 110, // how fast he drifts down under the parachute
  chuteDrift: 160, // how fast left and right steer it
  poopBoost: 645, // how much upwards a poop pushes him
  poopCool: 1, // seconds before the poopy pill can be used again
  poopLoop: 1500, // points for a full somersault after a poop: a Poopy Loopy
  rocketSpeed: 480,
  rocketTurn: 2.6, // radians a second
  rocketScore: 120, // rainbow points for each second of flight
  rocketSwoop: 3, // looped right over, he falls off and it swoops round this much faster
  rocketDash: 1.8, // then it shoots off this much faster: land back on it in time for ×2
  rocketCatch: 42, // how near it he has to come down to land back on it
  rocketCatchTime: 2.2, // seconds it waits for him, shooting off
  rocketAway: 1.6, // missed: it speeds off at this much faster, at a random angle
  rocketAwayAngle: 1.05, // up to this far above or below level (radians: 60°)
  rocketFizzle: 0.6, // caught: it fizzles out, slowing to this, and comes down on the next ledge
  rocketPowder: 260, // a rocket bursting this near him turns his coat to a rainbow
  ladderLength: 300, // the furthest a ladder reaches
  // the rescue helicopter
  heliSpeed: 650,
  heliClimb: 400, // how fast it rises and comes down with him
  heliHover: 170, // how high over him it hovers, and so how long its rope is
  heliRope: 220, // how fast the rope drops
  heliCarry: 110, // how far below it he hangs, carried
  heliCruise: 320, // how far over the highest top on the way it flies
  ladderSpeed: 165, // how fast it extends (at its slowest)
  ladderFast: 3, // each ladder goes out between 1 and this many times as fast, at random
  ladderScore: [0.5, 3], // across it: a landing's points times this, from slowest to fastest
  // Stopping it: how far from just reaching the far side (units, minus is short) each zone
  // starts, and the chance a stop there fails. Past green it's too long, and red again.
  ladderOrange: -35,
  ladderYellow: -19,
  ladderGreen: [-7, 5],
  ladderOver: 18, // past green, how much further it goes before it snaps by itself
  ladderFail: { red: 1, orange: 1 / 3, yellow: 1 / 6, green: 0, over: 1 },
  shaveLift: 1.7, // his bare skin as a kite: glide lift ×
  shaveTurn: 1.8, // and turning ×
  hatLift: 2, // the hat: upward wind ×
  buskTime: 5, // seconds of playing the bajo sexto
  notes: 3, // falls the music notes cushion
  // the giant bajo swing: up and down on a ledge lays the notes out in an arc along the arrow,
  // and Jump has a giant bajo sexto smack him along it like a golf ball
  golfArcRate: 0.7, // how fast up and down stretch the arc (the whole range a second, ÷ this)
  golfSpeed: [300, 1000], // the arc's speed, shortest to furthest
  golfGravity: 900, // how fast it curves down
  golfMaxTime: 5, // seconds of arc at most
  golfHit: 3.6, // seconds from Jump to the smack: it lines up, waggles, swings back, swings
  golfScreech: 0.7, // seconds of skidding to a halt on a ledge at the arc's end
  golfScore: 60, // a Musico Bono: points for each metre along the arc
  golfCrashTime: 1.2, // crashed: seconds before the bajo comes back for him
  golfScoop: 2.4, // and seconds it takes to carry him back
  // the jar of tadpoles: frog legs and a long tongue, until the end of the level
  drinkTime: 1.6, // seconds of gulping
  frogJump: 2, // jumps launch this much faster (so about four times as high)
  frogTip: 2, // teetering at an edge, he goes over this much faster
  frogTap: 0.5, // and each tap rights him this much as far
  tripEvery: 9, // on a ledge, he trips on his tongue about this often (seconds)
  tripEdge: 26, // tripping this near an edge sets him teetering
  // Mum's photo: love hearts round him, and every wind swirl a heart wind
  mumPhotos: 5, // photos to collect before they come round again
  loveLift: 520, // how fast a heart wind carries him up
  loveForward: 260, // and on
  loveGrip: 5, // how quickly it takes hold of him (per second)
};

export const CAMERA = {
  view: 900, // units across the screen standing still: close in on Jeremy
  maxView: 6500,
  speedZoom: 1.2, // extra units of view for each unit/s of speed
  airZoom: 0.5, // extra units of view for each unit of height above the ground
  surveyView: 9000, // holding Look Ahead
  follow: 4,
  shake: 1, // screen shake strength
  gore: 1, // how much blood (0 to 2)
};

const LEVEL_ITEMS = [
  ['clusters', 'Spike Groups', 1, 8, 1],
  ['spikes', 'Spikes per Group', 1, 12, 1],
  ['gap', 'Gap Between Spikes', 30, 600, 5],
  ['gapJitter', 'Uneven Gaps', 0, 0.8, 0.05],
  ['topWidth', 'Spike Top Width', 24, 240, 2],
  ['widthVary', 'Spike Widths Vary', 0, 0.8, 0.05],
  ['topVary', 'Spike Heights Vary', 0, 600, 10],
  ['canyonWidth', 'Canyon Width', 600, 8000, 100],
  ['canyonDepth', 'Canyon Depth', 400, 4000, 50],
  ['canyonRise', 'Far Side Higher By', -800, 1000, 25],
  ['canyonRiseVary', 'Far Side Height Varies', 0, 800, 25],
  ['swirlSpacing', 'Swirl Spacing', 200, 2500, 25],
  ['swirlStrength', 'Swirl Strength', 200, 3000, 25],
  ['swirlRadius', 'Swirl Size', 120, 700, 10],
  ['swirlDepth', 'Swirls Below Rim', 0, 2000, 25],
  ['swirlTall', 'Swirl Height', 0.5, 3, 0.05],
  ['swirlWall', 'Last Swirl From Wall', 0.3, 2, 0.05],
];

/** The Tuning panel's sliders: [key, label, min, max, step]. */
export const TUNING_TABS = [
  {
    name: 'Mountains', target: TERRAIN, key: 'TERRAIN', rebuild: true, items: [
      ['seed', 'Seed', 1, 9999, 1],
      ['summit', 'Summit Height', 1500, 8000, 100],
      ['crevasse', 'Crevasse Depth', 150, 2000, 25],
      ['wallSteep', 'Spike Sides', 0.2, 1, 0.05],
      ['wideChance', 'Broad Spike Tops', 0, 0.5, 0.01],
      ['wideTop', 'Broad Tops Are Wider', 1.5, 6, 0.1],
      ['roughness', 'Roughness', 0, 3, 0.1],
      ['trees', 'Forests', 0, 1, 0.05],
      ['treeline', 'Treeline', 0, 1, 0.02],
      ['snowline', 'Snowline', 0, 1, 0.02],
    ],
  },
  { name: 'Easiest', target: EASY, key: 'EASY', rebuild: true, items: LEVEL_ITEMS },
  { name: 'Hardest', target: HARD, key: 'HARD', rebuild: true, items: LEVEL_ITEMS },
  {
    name: 'Jumping', target: GOAT, key: 'GOAT', items: [
      ['aimRate', 'Aim Speed', 10, 300, 5],
      ['jumpMin', 'Weakest Jump', 50, 800, 10],
      ['jumpMax', 'Strongest Jump', 300, 2000, 10],
      ['chargeTime', 'Time to Full Power', 0.2, 3, 0.05],
      ['autoWalk', 'Walks Himself Up To', 0, 500, 10],
      ['climbReach', 'Scrambles Up', 0, 300, 5],
      ['grabReach', 'Grabs a Lip From', 0, 150, 5],
      ['edgeWobble', 'Wobbles Within', 0, 40, 1],
      ['tipPoint', 'Tipping Point', 0.1, 1, 0.05],
      ['tapPush', 'Tap Pushes Back', 0, 0.5, 0.01],
      ['haulTap', 'Tap Hauls Up', 0.05, 1, 0.05],
      ['hangTime', 'Hangs On For', 0.5, 6, 0.1],
      ['landSafe', 'Safe Landing Speed', 150, 2000, 10],
      ['tuckBonus', 'Tucked Landing Bonus', 0, 3, 0.05],
      ['stretchPenalty', 'Stretched Landing Penalty', 0, 0.9, 0.05],
      ['landDeath', 'Fatal Landing (× Safe)', 1.1, 4, 0.05],
      ['fatalFall', 'Fatal Tumble Depth', 50, 2000, 10],
      ['gravity', 'Gravity', 300, 2500, 10],
    ],
  },
  {
    name: 'Gliding', target: GOAT, key: 'GOAT', items: [
      ['airTurn', 'Air Turning', 0.5, 15, 0.25],
      ['glideLift', 'Glide Lift', 0, 0.03, 0.0005],
      ['glideDrag', 'Glide Drag', 0, 0.004, 0.00005],
      ['glideTrim', 'Glide Angle', 0, 40, 1],
      ['airDrag', 'Air Drag', 0, 0.003, 0.00005],
    ],
  },
  {
    name: 'Camera', target: CAMERA, key: 'CAMERA', items: [
      ['view', 'View Width Standing', 300, 4000, 50],
      ['maxView', 'Widest View', 1000, 12000, 100],
      ['speedZoom', 'Zoom with Speed', 0, 5, 0.1],
      ['airZoom', 'Zoom with Height', 0, 3, 0.05],
      ['surveyView', 'Look Ahead View', 2000, 30000, 500],
      ['follow', 'Follow', 0.5, 15, 0.25],
      ['shake', 'Screen Shake', 0, 3, 0.1],
      ['gore', 'Gore', 0, 2, 0.1],
    ],
  },
];

/**
 * How hard level `level` (1 to 8) of chapter `chapter` (1 to 8) is, from 0 (EASY) to 1 (HARD):
 * partly the level, more the chapter, so the Alps stay gentle and Everest is brutal.
 */
export function difficulty(level, chapter = 1) {
  const t = 0.4 * ((level - 1) / (LEVEL_COUNT - 1)) + 0.6 * ((chapter - 1) / 7);
  return Math.max(0, Math.min(1, t));
}

/** The level's parameters: EASY at difficulty 0, HARD at 1. */
export function levelParams(level, chapter = 1) {
  const t = difficulty(level, chapter);
  const out = { level, chapter, id: (chapter - 1) * LEVEL_COUNT + level, difficulty: t };
  for (const k of Object.keys(EASY)) {
    const v = EASY[k] + (HARD[k] - EASY[k]) * t;
    out[k] = k === 'clusters' || k === 'spikes' ? Math.round(v) : v;
  }
  return out;
}

/** The defaults, before any saved tuning. */
export const DEFAULTS = { TERRAIN: { ...TERRAIN }, EASY: { ...EASY }, HARD: { ...HARD }, GOAT: { ...GOAT }, CAMERA: { ...CAMERA } };
