// The eight chapters: mountain ranges around the world, ten levels each, ending on Everest.
// A chapter sets how its levels look (sky, rock, what covers the tops, trees, the landmark in
// the distance, props on the tops, animals, weather) and what new trouble it brings, and from
// which level. How hard a level is comes from config.js (difficulty and levelParams).
//
//   sky        top, middle and bottom of the sky
//   ranges     the three distant ranges, farthest first; rangeSnow: snow on their peaks
//   rock       the rock's colour low down, and how it changes higher up (rockAlt)
//   stone      the rock's texture (render/terrain.js): its facets' size and lean, cracks, bands
//              of another colour (alt), and the kind's own touches (bricks, moss, gloss)
//   cover      what lies on up-facing rock above the snowline (snow, sand) and below the treeline
//   terrain    TERRAIN overrides (snowline, treeline, trees, wallSteep, roughness)
//   style      the spikes' shape: rock, steps (pyramids and temples), pillar (karst), ice
//   trees      pine, broadleaf, palm, cherry, bamboo or none
//   landmark   drawn in the distance; props stand on the tops; animals wander about
//   weather    { kind, from: level, strength }: rain, snow, heat, blizzard, mist, sandstorm
//   beasts     [kind, from level]: the animals on the summit, and what they do (src/sim/animals.js)
//   hazards    { name: level it starts at }

export const CHAPTERS = [
  {
    id: 'alps', name: 'The Alps', place: 'Switzerland',
    blurb: 'Cowbells, chalets and the Matterhorn. Learn to leap.',
    sky: ['#3f86c6', '#a9cbe6', '#dbe9f2'], ranges: ['#b9cde0', '#9fb7cc', '#8aa3b9'], rangeSnow: true,
    rock: [158, 156, 152], rockAlt: [-10, -6, 4], deep: [96, 94, 92], stone: { kind: 'granite', cell: [40, 30], tilt: 0.35, jitter: 0.9, relief: 0.4, crack: 0.35, vary: 0.1, alt: [122, 124, 128], band: 0.15 },
    cover: { top: [236, 242, 250], grass: [98, 150, 64], dirt: [118, 94, 68] },
    terrain: { snowline: 0.98, treeline: 0.42, trees: 0.6, crag: 16, cragScale: 44 },
    style: 'rock', trees: 'pine', landmark: 'matterhorn', props: ['chalet', 'flagpole'], animals: ['cow'],
    weather: { kind: 'clear' }, beasts: [['cow', 1], ['cow', 1]], hazards: {},
  },
  {
    id: 'rockies', name: 'The Rockies', place: 'Canada',
    blurb: 'Pine forests, turquoise lakes, bears, and the mighty eagle.',
    sky: ['#2f74b5', '#9cc3e4', '#d9eaf5'], ranges: ['#a9bfd3', '#8ea8bf', '#6f8aa3'], rangeSnow: true,
    rock: [184, 174, 152], rockAlt: [-14, -12, -6], deep: [104, 98, 86], stone: { kind: 'limestone', cell: [70, 18], tilt: 0.04, jitter: 0.5, relief: 0.35, crack: 0.6, vary: 0.08, alt: [150, 140, 120], band: 0.55 },
    cover: { top: [236, 242, 250], grass: [76, 128, 66], dirt: [104, 86, 64] },
    terrain: { snowline: 0.99, treeline: 0.5, trees: 0.85, crag: 18, cragScale: 60, cragStretch: [1.8, 0.5] },
    style: 'rock', trees: 'pine', landmark: 'lake', props: ['cabin', 'totem'], animals: ['bear', 'moose'],
    weather: { kind: 'rain', from: 6, strength: 0.6 }, beasts: [['bear', 1], ['moose', 4]], hazards: { eagle: 3 },
  },
  {
    id: 'andes', name: 'The Andes', place: 'Peru',
    blurb: 'Machu Picchu, llamas and condors. Old stone crumbles.',
    sky: ['#3a7fcf', '#a5c9ec', '#e6eef2'], ranges: ['#b8c4d2', '#98a7b8', '#7d8c9c'], rangeSnow: true,
    rock: [156, 108, 86], rockAlt: [-8, -6, 0], deep: [86, 60, 50], stone: { kind: 'andesite', cell: [30, 26], tilt: 0.2, jitter: 0.35, relief: 0.55, crack: 0.75, vary: 0.14, alt: [118, 76, 62], band: 0.3 },
    cover: { top: [236, 242, 250], grass: [104, 146, 70], dirt: [122, 98, 70] },
    terrain: { snowline: 0.99, treeline: 0.55, trees: 0.7, crag: 20, cragScale: 34 },
    style: 'rock', trees: 'broadleaf', landmark: 'machu', props: ['ruin', 'terrace'], animals: ['llama'],
    weather: { kind: 'mist', from: 4, strength: 0.6 }, beasts: [['llama', 1], ['llama', 5]], hazards: { condor: 4, crumble: 2 },
  },
  {
    id: 'sahara', name: 'The Sahara', place: 'Egypt',
    blurb: 'Pyramids for spikes, camels, thermals and sandstorms.',
    sky: ['#4a8fd0', '#bcd8ea', '#f4e2bd'], ranges: ['#e2c79a', '#d6b47e', '#c49d64'], rangeSnow: false,
    rock: [216, 174, 116], rockAlt: [-6, -6, -4], deep: [156, 120, 80], stone: { kind: 'sandstone', cell: [44, 22], tilt: 0, jitter: 0.12, relief: 0.25, crack: 0.8, vary: 0.08, alt: [196, 150, 96], band: 0.35, bricks: true },
    cover: { top: [236, 206, 150], grass: [236, 206, 150], dirt: [214, 182, 128] },
    terrain: { snowline: 2, treeline: 0.3, trees: 0.25, roughness: 0.6, crag: 0 },
    style: 'steps', trees: 'palm', landmark: 'pyramids', props: ['obelisk', 'tent'], animals: ['camel'],
    weather: { kind: 'heat', from: 1, strength: 1 }, beasts: [['camel', 1]], hazards: { thermals: 1, sandstorm: 5 },
  },
  {
    id: 'zhangjiajie', name: 'Zhangjiajie', place: 'China',
    blurb: 'Pillars in the mist, pagodas, cranes. Wet tops are slippery.',
    sky: ['#6f95b8', '#b9cbd8', '#dfe7ea'], ranges: ['#b7c5cc', '#9fb0b8', '#86989f'], rangeSnow: false,
    rock: [170, 156, 132], rockAlt: [-6, -4, 2], deep: [96, 90, 80], stone: { kind: 'karst', cell: [16, 70], tilt: 0, jitter: 0.5, relief: 0.45, crack: 0.7, vary: 0.1, alt: [96, 120, 84], band: 0.35, moss: true },
    cover: { top: [88, 140, 74], grass: [88, 140, 74], dirt: [96, 84, 66] },
    terrain: { snowline: 2, treeline: 2, trees: 0.9, wallSteep: 0.22, crag: 16, cragScale: 50, cragStretch: [0.5, 2] },
    style: 'pillar', trees: 'bamboo', landmark: 'pillars', props: ['pagoda', 'lantern'], animals: ['crane'],
    weather: { kind: 'rain', from: 3, strength: 0.8 }, beasts: [['monkey', 1], ['monkey', 4]], hazards: { slippery: 3 },
  },
  {
    id: 'fuji', name: 'Mount Fuji', place: 'Japan',
    blurb: 'Cherry blossom, torii gates, snow monkeys. Tokyo in the distance.',
    sky: ['#5c8fd0', '#c6d6ee', '#f6e4ea'], ranges: ['#c3c9dc', '#a9b1c9', '#8f99b5'], rangeSnow: true,
    rock: [86, 78, 84], rockAlt: [-6, -6, 0], deep: [46, 42, 46], stone: { kind: 'basalt', cell: [14, 58], tilt: 0, jitter: 0.15, relief: 0.6, crack: 0.9, vary: 0.1, alt: [110, 62, 52], band: 0.25 },
    cover: { top: [240, 244, 252], grass: [110, 152, 82], dirt: [112, 90, 74] },
    terrain: { snowline: 0.99, treeline: 0.5, trees: 0.7, crag: 14, cragScale: 30, cragStretch: [0.45, 1.6] },
    style: 'rock', trees: 'cherry', landmark: 'fuji', props: ['torii', 'lantern'], animals: ['monkey'],
    weather: { kind: 'snow', from: 7, strength: 0.6 }, beasts: [['monkey', 1]], hazards: { eagle: 5, gusty: 4 },
  },
  {
    id: 'antarctica', name: 'Antarctica', place: 'The South Pole',
    blurb: 'Icebergs, penguins and blizzards. Ice is slippery.',
    sky: ['#2b5f9e', '#9fc2e0', '#e8f2f8'], ranges: ['#d8e6f2', '#c0d4e6', '#a6c0d8'], rangeSnow: true,
    rock: [196, 224, 240], rockAlt: [8, 6, 4], deep: [92, 136, 172], stone: { kind: 'ice', cell: [64, 46], tilt: 0.1, jitter: 0.8, relief: 0.35, crack: 0.45, vary: 0.05, alt: [150, 196, 226], band: 0.3, gloss: true },
    cover: { top: [244, 248, 252], grass: [244, 248, 252], dirt: [210, 226, 238] },
    terrain: { snowline: 0.05, treeline: -1, trees: 0, crag: 12, cragScale: 70 },
    style: 'ice', trees: 'none', landmark: 'icebergs', props: ['station', 'flagpole'], animals: ['penguin'],
    weather: { kind: 'blizzard', from: 4, strength: 0.8 }, beasts: [['penguin', 1], ['penguin', 3], ['penguin', 6]], hazards: { slippery: 1, gusty: 3 },
  },
  {
    id: 'everest', name: 'Everest', place: 'The Himalaya',
    blurb: 'Prayer flags, yaks, snow leopards. The top of the world.',
    sky: ['#1d4f93', '#7eaedd', '#d8e8f4'], ranges: ['#c9d6e6', '#aebfd4', '#93a7c0'], rangeSnow: true,
    rock: [108, 102, 100], rockAlt: [-6, -4, 8], deep: [58, 56, 56], stone: { kind: 'schist', cell: [56, 14], tilt: 0.55, jitter: 0.6, relief: 0.5, crack: 0.6, vary: 0.1, alt: [178, 150, 90], band: 0.6, yellowBand: true },
    cover: { top: [242, 246, 252], grass: [242, 246, 252], dirt: [200, 210, 222] },
    terrain: { snowline: 0.3, treeline: -1, trees: 0, crag: 22, cragScale: 52, cragStretch: [1.6, 0.6] },
    style: 'rock', trees: 'none', landmark: 'everest', props: ['prayerflags', 'tent'], animals: ['yak'],
    weather: { kind: 'snow', from: 1, strength: 0.7 }, beasts: [['yak', 1], ['leopard', 4]], hazards: { eagle: 2, gusty: 1, crumble: 5, slippery: 7 },
  },
];

export const CHAPTER_COUNT = CHAPTERS.length;
export const LEVELS_PER_CHAPTER = 8;

/** Does `hazard` trouble level `level` of chapter `ch`? */
export const hasHazard = (ch, hazard, level) => ch.hazards[hazard] != null && level >= ch.hazards[hazard];
