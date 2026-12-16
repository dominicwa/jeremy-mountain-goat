// The songs, as note data (src/audio/music.js says how to read a pattern). All original.
// The title song is a drum roll up to a summit and a goat's bleat from the top; each chapter has a slow, quiet piece
// for its canyons, with an instrument or two of its part of the world.

const n = (d, len) => d + '_'.repeat(len - 1); // a note held `len` sixteenths
const r = (len) => '.'.repeat(len); // a rest
const MINOR = [0, 2, 3, 5, 7, 8, 10], MAJ_PENTA = [0, 2, 4, 7, 9], MIN_PENTA = [0, 3, 5, 7, 10];

export const SONGS = {
  // The Summit Call: high drums climbing to a crash, and Jeremy's bleat from the top.
  // Eight bars: quarter notes, then eighths, then sixteenths, a roll up two octaves of toms,
  // the hit, and the bleat ringing out over it.
  intro: {
    bpm: 116, root: 62, scale: MINOR, gain: 0.55, reverb: 0.3, echo: { beats: 0.75, feedback: 0.3, mix: 0.18 }, fadeIn: 0.3,
    tracks: [
      { inst: 'tom', oct: 1, vol: 0.34, pan: 0.15, cres: [0, 95, 0.25, 1], pat:
        '1...1...1...5... 1...1...5...5... 1.1.5.1.1.1.5.5. 1.1.5.1.5.5.8.8. 5151515151515151 123456789abcdeee 1' + r(15) + r(16) },
      { inst: 'tom', oct: 0, vol: 0.26, pan: -0.2, cres: [0, 95, 0.2, 1], pat:
        r(16) + '......5.......5. ..5...5...5...5. ..5...5...5.5.5. 5.5.5.5.5.5.5.5. 5555555555555555 1' + r(15) + r(16) },
      { inst: 'snare', vol: 0.22, pan: 0.1, cres: [32, 95, 0.2, 1], pat: r(32) + '....o.......o... ....o.......o.o. o.o.o.o.o.o.o.o. oooooooooooooooo x' + r(15) + r(16) },
      { inst: 'bass', oct: -1, vol: 0.42, cres: [0, 95, 0.4, 1], pat: '1.......1....... 1.......1....... 1...1...1...1... 1...1...1...1... 1.1.1.1.1.1.1.1. 1.1.1.1.5.5.7.7. ' + n(1, 16) + r(16) },
      { inst: 'pad', oct: 0, vol: 0.16, chord: [0, 2, 4], cres: [0, 95, 0.3, 1], pat: n(1, 32) + n(3, 32) + n(4, 16) + n(5, 16) + r(32) },
      { inst: 'swell', vol: 0.12, pat: r(64) + n('x', 32) + r(32) },
      { inst: 'crash', vol: 0.32, pat: r(96) + 'x' + r(31) },
      { inst: 'brass', oct: 0, vol: 0.32, chord: [0, 2, 4], pat: r(96) + n(1, 6) + r(26) },
      // Jeremy, from the summit: a long "maaa", and a "ba-aa" after it
      { inst: 'bleat', oct: 0, vol: 0.6, pat: r(98) + n(5, 12) + r(2) + n(8, 3) + n(5, 9) + r(4) },
    ],
  },

  // The Alps: an alphorn far off, a yodel's leaps on the flute, a cowbell somewhere below
  alps: {
    bpm: 72, root: 62, scale: MAJ_PENTA, gain: 0.5, reverb: 0.6, echo: { beats: 0.75, feedback: 0.35, mix: 0.25 },
    tracks: [
      { inst: 'pad', oct: -1, vol: 0.16, chord: [0, 2, 4], pat: n(1, 64) + n(4, 64) + n(5, 64) + n(4, 64) },
      { inst: 'horn', oct: -1, vol: 0.2, pan: -0.3, pat: n(1, 24) + r(8) + n(4, 16) + r(16) + n(1, 32) + r(64) },
      { inst: 'flute', oct: 1, vol: 0.17, pan: 0.25, p: 0.85, pat: r(16) + '4_6_8___7_6_4___' + r(32) + '1_4_6___5___4___' + r(48) },
      { inst: 'cowbell', vol: 0.07, pan: 0.5, p: 0.35, pat: 'x' + r(23) + 'o' + r(23) },
    ],
  },

  // The Rockies: a low drone of fifths, a breathy wooden flute, a slow heartbeat on the drum
  rockies: {
    bpm: 66, root: 52, scale: MIN_PENTA, gain: 0.5, reverb: 0.7, echo: { beats: 1.5, feedback: 0.4, mix: 0.3 },
    tracks: [
      { inst: 'drone', oct: 0, vol: 0.14, chord: [0, 3], pat: n(1, 128) },
      { inst: 'shaku', oct: 1, vol: 0.18, pan: 0.2, pat: r(32) + n(5, 12) + '4_' + n(3, 18) + r(16) + n(1, 24) + r(24) + '3_4_' + n(5, 20) + r(40) },
      { inst: 'drum', vol: 0.2, pat: 'x..o' + r(28) },
      { inst: 'bell', oct: 2, vol: 0.05, pan: -0.4, p: 0.4, pat: '5' + r(23) + '4' + r(39) },
    ],
  },

  // The Andes: pan pipes over a drone, a charango strummed now and then, the bombo drum
  andes: {
    bpm: 76, root: 57, scale: MIN_PENTA, gain: 0.5, reverb: 0.6, echo: { beats: 0.75, feedback: 0.35, mix: 0.25 },
    tracks: [
      { inst: 'drone', oct: -1, vol: 0.12, pat: n(1, 96) + n(4, 32) },
      { inst: 'pan', oct: 1, vol: 0.2, pan: 0.2, pat: r(16) + '5___4_3_1_______' + r(16) + '3_4_5___7___5___' + r(16) + '4_3_1_3_4_______' + r(32) },
      { inst: 'charango', oct: 0, vol: 0.12, pan: -0.3, p: 0.7, chord: [0, 2], pat: '1..1..1.' + r(24) + '4..4..4.' + r(24) },
      { inst: 'drum', vol: 0.12, pat: 'x.....o.' + r(24) },
    ],
  },

  // The Sahara: an oud winding round a drone in a desert mode, the frame drum's doum and tek,
  // and a ney's long breath
  sahara: {
    bpm: 70, root: 50, scale: [0, 1, 4, 5, 7, 8, 10], gain: 0.5, reverb: 0.65, echo: { beats: 0.5, feedback: 0.3, mix: 0.22 },
    tracks: [
      { inst: 'drone', oct: 0, vol: 0.13, chord: [0, 4], pat: n(1, 128) },
      { inst: 'oud', oct: 1, vol: 0.2, pan: 0.15, pat: r(8) + '5_6_5_4_3_____2_1_______' + r(24) + '3_4_5_6_8___7_6_5_______' + r(32) + '6_5_4_3_2___1___' + r(32) },
      { inst: 'frame', vol: 0.16, pan: -0.2, p: 0.9, pat: 'x..o..x.o..o....' + r(16) },
      { inst: 'shaku', oct: 1, vol: 0.09, pan: -0.4, p: 0.5, pat: r(64) + n(5, 24) + n(6, 8) + n(5, 32) + r(64) },
    ],
  },

  // Zhangjiajie: a guzheng rippling up through the mist and sliding into long notes
  zhangjiajie: {
    bpm: 64, root: 55, scale: MAJ_PENTA, gain: 0.5, reverb: 0.7, echo: { beats: 1, feedback: 0.45, mix: 0.3 },
    tracks: [
      { inst: 'pad', oct: 0, vol: 0.11, chord: [0, 2, 4], pat: n(1, 64) + n(5, 64) + n(4, 64) + n(1, 64) },
      { inst: 'zheng', oct: 1, vol: 0.18, pan: 0.2, p: 0.9, pat: '1.2.3.5.6.8.' + r(20) + r(32) + '6_5_3___2_1___' + r(18) + '5.6.8.9.a___' + r(52) },
      { inst: 'zheng', oct: 1, vol: 0.14, pan: -0.25, p: 0.6, slide: true, pat: r(48) + n(5, 16) + r(32) + n(3, 16) + r(64) },
      { inst: 'block', vol: 0.07, pan: 0.4, p: 0.5, pat: 'x' + r(15) + 'o' + r(47) },
    ],
  },

  // Mount Fuji: koto and shakuhachi in an old Japanese mode, a temple bell far away
  fuji: {
    bpm: 60, root: 52, scale: [0, 1, 5, 7, 8], gain: 0.5, reverb: 0.75, echo: { beats: 1, feedback: 0.4, mix: 0.28 },
    tracks: [
      { inst: 'drone', oct: -1, vol: 0.07, pat: n(1, 192) },
      { inst: 'koto', oct: 1, vol: 0.2, pan: 0.2, pat: r(8) + '1_2_4_____5_4___' + r(24) + '5_6_8_______6_5_4_______' + r(40) + '2_1_' + r(28) },
      { inst: 'shaku', oct: 1, vol: 0.15, pan: -0.2, pat: r(64) + n(4, 20) + n(5, 4) + n(4, 24) + r(48) + n(2, 16) + n(1, 32) + r(48) },
      { inst: 'bell', oct: 0, vol: 0.06, pan: -0.5, p: 0.6, pat: '1' + r(95) },
    ],
  },

  // Antarctica: glass bells in the cold, a slow floating chord, a whale singing under the ice
  antarctica: {
    bpm: 58, root: 54, scale: [0, 2, 4, 6, 7, 9, 11], gain: 0.5, reverb: 0.85, echo: { beats: 1.5, feedback: 0.5, mix: 0.35 },
    tracks: [
      { inst: 'pad', oct: 0, vol: 0.11, chord: [0, 2, 4], pat: n(1, 96) + n(2, 96) },
      { inst: 'glass', oct: 1, vol: 0.1, pan: 0.3, p: 0.55, pat: '5' + r(15) + '8' + r(31) + '4' + r(15) + 'b' + r(31) + '7' + r(23) + '9' + r(39) },
      { inst: 'whale', oct: -1, vol: 0.06, pan: -0.3, p: 0.6, pat: r(64) + n(5, 24) + r(40) + n(4, 32) + r(96) },
    ],
  },

  // Everest: singing bowls, the deep Tibetan long horn, a small cymbal, a flute far above
  everest: {
    bpm: 54, root: 49, scale: MIN_PENTA, gain: 0.5, reverb: 0.8, echo: { beats: 2, feedback: 0.35, mix: 0.25 },
    tracks: [
      { inst: 'drone', oct: -1, vol: 0.09, chord: [0, 3], pat: n(1, 128) },
      { inst: 'horn', oct: -2, vol: 0.13, pat: n(1, 48) + r(16) + n(1, 24) + n(2, 8) + r(64) },
      { inst: 'bowl', oct: 0, vol: 0.17, pan: 0.2, p: 0.8, pat: '1' + r(47) + '4' + r(47) + '5' + r(31) },
      { inst: 'ting', vol: 0.05, pan: -0.3, pat: 'x' + r(95) },
      { inst: 'flute', oct: 2, vol: 0.06, pan: 0.4, p: 0.5, pat: r(96) + '5_4_3_____1_____' + r(48) },
    ],
  },
};
