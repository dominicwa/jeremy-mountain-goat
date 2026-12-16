// The songs, as note data (src/audio/music.js says how to read a pattern). All original.
// The title song is a drum roll up to a summit and a goat's bleat from the top; each chapter has a slow, quiet piece
// for its canyons, with an instrument or two of its part of the world.

const n = (d, len) => d + '_'.repeat(len - 1); // a note held `len` sixteenths
const r = (len) => '.'.repeat(len); // a rest
/** A pattern made exactly `len` sixteenths long: rests added at the end, or cut short. */
const fit = (pat, len) => { const q = pat.replace(/\s+/g, ''); return q.length >= len ? q.slice(0, len) : q + r(len - q.length); };
const MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10], MAJ_PENTA = [0, 2, 4, 7, 9], MIN_PENTA = [0, 3, 5, 7, 10];

/** A scale degree as a pattern character (1 to 9, then a to e). */
const dg = (d) => (d < 10 ? String(d) : 'abcde'[d - 10]);
/** A bar of a chord's notes going up and down in eighths, from degree d. */
const arp = (d) => [d, d + 2, d + 4, d + 7, d + 4, d + 2, d + 4, d + 2].map((x) => dg(x) + '.').join('');
const IL = 368; // the title song's length in sixteenths (23 bars)

export const SONGS = {
  // The Summit Call: high drums climbing to a crash, and Jeremy's bleat from the top.
  // Eight bars: quarter notes, then eighths, then sixteenths, a roll up two octaves of toms,
  // the hit, and the bleat ringing out over it; then fifteen bars of quiet mist before it comes round.
  intro: {
    bpm: 116, root: 62, scale: MINOR, gain: 0.55, reverb: 0.3, echo: { beats: 0.75, feedback: 0.3, mix: 0.18 }, fadeIn: 0.3,
    tracks: [
      { inst: 'tom', oct: 1, vol: 0.34, pan: 0.15, cres: [0, 95, 0.25, 1], pat:
        fit('1...1...1...5... 1...1...5...5... 1.1.5.1.1.1.5.5. 1.1.5.1.5.5.8.8. 5151515151515151 123456789abcdeee 1', IL) },
      { inst: 'tom', oct: 0, vol: 0.26, pan: -0.2, cres: [0, 95, 0.2, 1], pat:
        fit(r(16) + '......5.......5. ..5...5...5...5. ..5...5...5.5.5. 5.5.5.5.5.5.5.5. 5555555555555555 1', IL) },
      { inst: 'snare', vol: 0.22, pan: 0.1, cres: [32, 95, 0.2, 1], pat: fit(r(32) + '....o.......o... ....o.......o.o. o.o.o.o.o.o.o.o. oooooooooooooooo x' + r(15) + r(16), IL) },
      { inst: 'bass', oct: -1, vol: 0.42, cres: [0, 95, 0.4, 1], pat: fit('1.......1....... 1.......1....... 1...1...1...1... 1...1...1...1... 1.1.1.1.1.1.1.1. 1.1.1.1.5.5.7.7. ' + n(1, 16) + r(16), IL) },
      { inst: 'pad', oct: 0, vol: 0.16, chord: [0, 2, 4], cres: [0, 95, 0.3, 1], pat: fit(n(1, 32) + n(3, 32) + n(4, 16) + n(5, 16) + r(32), IL) },
      { inst: 'swell', vol: 0.12, pat: fit(r(64) + n('x', 32) + r(32), IL) },
      { inst: 'crash', vol: 0.32, pat: fit(r(96) + 'x' + r(31), IL) },
      { inst: 'brass', oct: 0, vol: 0.32, chord: [0, 2, 4], pat: fit(r(96) + n(1, 6) + r(26), IL) },
      // Jeremy, from the summit: a long "maaa", and a "ba-aa" after it
      { inst: 'bleat', oct: 0, vol: 0.6, pat: fit(r(98) + n(5, 12) + r(2) + n(8, 3) + n(5, 9) + r(4), IL) },
      // then the mist: fifteen quiet bars (about half a minute) before the drums start again: a
      // low drone, slow chords (Dm Bb Gm A, F C Dm Bb A), a breathy flute wandering in two
      // phrases, a singing bowl, and glass chimes now and then
      { inst: 'drone', oct: -1, vol: 0.09, pat: fit(r(120) + n(1, 248), IL) },
      { inst: 'pad', oct: -1, vol: 0.1, chord: [0, 2, 4], cres: [128, 160, 0.2, 1], pat: fit(r(128) + n(1, 32) + n(6, 32) + n(4, 16) + n(5, 16) + n(3, 32) + n(7, 32) + n(1, 32) + n(6, 16) + n(5, 32), IL) },
      { inst: 'bowl', oct: -1, vol: 0.12, pat: fit(r(132) + '1' + r(127) + '5', IL) },
      { inst: 'shaku', oct: 1, vol: 0.1, pan: -0.25, pat:
        fit(r(144) + n(5, 8) + n(4, 4) + n(3, 4) + n(1, 12) + r(12) + n(3, 6) + n(4, 2) + n(5, 12) + r(4) + n(4, 8) + n(2, 8) + n(5, 12) + r(20) +
          n(3, 8) + n(5, 8) + n(6, 12) + r(4) + n(5, 6) + n(4, 2) + n(3, 12) + r(4) + n(2, 8) + n(1, 20), IL) },
      { inst: 'glass', oct: 1, vol: 0.07, pan: 0.3, pat:
        fit(r(136) + '5' + r(13) + '8' + r(19) + '3' + r(11) + '7' + r(23) + '5' + r(5) + '4' + r(41) + '8' + r(9) + '6' + r(27) + '3' + r(15) + '5' + r(21) + '1', IL) },
    ],
  },



  // The opening, in three parts (the game picks the one for the scene: see render/opening.js).
  // A Picnic: a sunny little tune in F, plucked, with a flute; it loops while he chases butterflies.
  picnic: {
    bpm: 100, root: 65, scale: MAJOR, gain: 0.55, reverb: 0.3, echo: { beats: 0.5, feedback: 0.25, mix: 0.15 }, fadeIn: 0.6,
    tracks: [
      // I vi IV V | I vi IV V I
      { inst: 'pluck', oct: 0, vol: 0.24, pan: -0.2, pat: [1, 6, 4, 5, 1, 6, 4, 1].map(arp).join('') },
      { inst: 'bass', oct: -1, vol: 0.3, pat: [1, 6, 4, 5, 1, 6, 4, 1].map((d) => n(dg(d), 6) + r(2) + n(dg(d), 6) + r(2)).join('') },
      { inst: 'flute', oct: 1, vol: 0.15, pan: 0.2, pat: fit(
        '3_5_8___7_5_3___' + '6_5_3___1_______' + '4_6_8___a_8_6___' + '7___5___2_______' +
        '3_5_8___7_5_3___' + '6_5_3___1___3___' + '4_6_8_6_5_4_3_2_' + '1_______' + r(8), 128) },
      { inst: 'glass', oct: 1, vol: 0.06, pan: 0.35, pat: fit(r(14) + '8' + r(17) + '5' + r(29) + 'a' + r(21) + '8' + r(13) + '5', 128) },
      { inst: 'tick', vol: 0.08, pat: '..x...x...x...x.'.repeat(8) },
    ],
  },
  // Swept Away: drums and a pounding bass in D minor as the river takes him; brass at the rapids.
  river: {
    bpm: 132, root: 62, scale: MINOR, gain: 0.6, reverb: 0.35, echo: { beats: 0.75, feedback: 0.3, mix: 0.15 }, fadeIn: 0.2,
    tracks: [
      { inst: 'tom', oct: 0, vol: 0.3, pan: -0.15, cres: [0, 128, 0.4, 1], pat: '1..1..1.1..1..5.'.repeat(15) + '1.1.5.5.8.8.5555' },
      { inst: 'tom', oct: 1, vol: 0.2, pan: 0.2, pat: r(128) + '..5...5...5.5.5.'.repeat(7) + '5555555555555555' },
      { inst: 'bass', oct: -1, vol: 0.4, pat: [1, 6, 7, 1, 1, 6, 7, 5, 1, 6, 7, 1, 6, 7, 5, 5].map((d) => (dg(d) + '.').repeat(8)).join('') },
      { inst: 'snare', vol: 0.18, pat: r(64) + '....o.......o...'.repeat(3) + 'o.o.o.o.oooooooo' + '....o.......o.o.'.repeat(7) + 'oooooooooooooooo' },
      { inst: 'pad', oct: -1, vol: 0.12, chord: [0, 2, 4], pat: [1, 6, 7, 1, 1, 6, 7, 5, 1, 6, 7, 1, 6, 7, 5, 5].map((d) => n(dg(d), 16)).join('') },
      { inst: 'swell', vol: 0.12, pat: r(96) + n('x', 32) + r(96) + n('x', 32) },
      { inst: 'crash', vol: 0.3, pat: fit(r(128) + 'x', 256) },
      { inst: 'brass', oct: 0, vol: 0.26, chord: [0, 2, 4], pat: fit(r(128) + [1, 6, 7, 1, 6, 7, 5, 5].map((d) => n(dg(d), 3) + r(5) + dg(d) + '.' + dg(d) + r(5)).join(''), 256) },
      { inst: 'horn', oct: 1, vol: 0.16, pan: 0.25, pat: fit(r(128) + n(5, 12) + n(4, 4) + n(3, 16) + n(4, 12) + n(5, 4) + n(1, 16) + n(3, 12) + n(4, 4) + n(5, 16) + n(7, 16) + n(5, 32), 256) },
    ],
  },
  // A New Herd: waking up among the cows, growing up with them, Mum's photo, the dream of
  // finding her, and the title. G major, 14 bars, in time with the scenes (bar 13 is the title).
  herd: {
    bpm: 74, root: 67, scale: MAJOR, gain: 0.6, reverb: 0.5, echo: { beats: 0.75, feedback: 0.3, mix: 0.2 }, fadeIn: 1.2,
    tracks: [
      // I IV vi V | I IV I V | vi IV vi V | I I
      { inst: 'pad', oct: 0, vol: 0.15, chord: [0, 2, 4], cres: [0, 48, 0.4, 1], pat: [1, 4, 6, 5, 1, 4, 1, 5, 6, 4, 6, 5, 1, 1].map((d, i) => n(dg(d), i === 13 ? 12 : 16) + (i === 13 ? r(4) : '')).join('') },
      { inst: 'bell', oct: 1, vol: 0.07, pan: 0.3, pat: fit('5' + r(7) + '3' + r(15) + '8' + r(11) + '6' + r(7) + '5' + r(3) + '4' + r(7) + '2', 224) },
      { inst: 'bowl', oct: -1, vol: 0.1, pat: fit('1' + r(47) + '5', 224) },
      // the walk: plucked chords and a soft tom, bars 4 to 8
      { inst: 'pluck', oct: 0, vol: 0.18, pan: -0.25, pat: fit(r(48) + [5, 1, 4, 1, 5].map(arp).join(''), 224) },
      { inst: 'tom', oct: -1, vol: 0.14, pat: fit(r(48) + '1.......1.......'.repeat(5) + r(48) + '1...1...1...1...1.1.1.1.5.5.5.5.', 224) },
      { inst: 'flute', oct: 1, vol: 0.15, pan: 0.2, pat: fit(r(64) + '5___3_5_6___5___' + '4___6_8_7___5___' + '3___5_4_3___2___' + '1_______' + r(8) +
        // the photo: a sad little phrase
        '6___5___3_______' + '4___3___2___1___' + r(32), 224) },
      // the dream, building: a horn climbing, a swell
      { inst: 'horn', oct: 0, vol: 0.18, pan: 0.15, pat: fit(r(160) + n(3, 8) + n(4, 8) + n(5, 8) + n(6, 8) + n(5, 8) + n(7, 8) + n(8, 16) + n(8, 16) + n(7, 4) + n(8, 12), 224) },
      { inst: 'swell', vol: 0.13, pat: fit(r(160) + n('x', 32), 224) },
      // the title: a crash and the brass
      { inst: 'crash', vol: 0.3, pat: fit(r(192) + 'x', 224) },
      { inst: 'brass', oct: 0, vol: 0.28, chord: [0, 2, 4], pat: fit(r(192) + n(1, 8) + r(2) + n(5, 4) + r(2) + n(1, 12) + r(4), 224) },
      { inst: 'bass', oct: -1, vol: 0.3, pat: fit(r(48) + [5, 1, 4, 1, 5, 6, 4, 6, 5, 1, 1].map((d) => n(dg(d), 8) + r(8)).join(''), 224) },
    ],
  },

  // Rainbow Disco: his coat a rainbow, for the rest of the level. Four on the floor in A minor,
  // an octave bass, offbeat hats, chord stabs and a little string riff.
  disco: {
    bpm: 120, root: 57, scale: MINOR, gain: 0.55, reverb: 0.25, echo: { beats: 0.5, feedback: 0.25, mix: 0.12 }, fadeIn: 0.3,
    tracks: [
      { inst: 'drum', oct: -1, vol: 0.4, pat: '1...1...1...1...'.repeat(8) },
      { inst: 'tick', vol: 0.12, pat: '..x...x...x...x.'.repeat(8) },
      { inst: 'snare', vol: 0.14, pat: '....o.......o...'.repeat(8) },
      { inst: 'bass', oct: -1, vol: 0.36, pat: [1, 1, 6, 6, 4, 4, 5, 5].map((d) => (dg(d) + '.' + dg(d + 7) + '.').repeat(4)).join('') },
      { inst: 'pluck', oct: 0, vol: 0.18, chord: [0, 2, 4], pat: [1, 1, 6, 6, 4, 4, 5, 5].map((d) => ('..' + dg(d) + '...' + dg(d) + '.').repeat(2)).join('') },
      { inst: 'brass', oct: 1, vol: 0.12, pat: fit('5_5_8___7_5_4___' + r(16) + '3_3_6___5_4_3___' + r(16) + '5_5_8___a_8_7___' + r(16) + '8_7_5___4_3_2___' + r(16), 128) },
    ],
  },

  // The Ending: Jeremy's last climb through the mist (a lonely flute over dark chords), the
  // build as the mist clears, the climax as he finds his Mum (brass, a crash, two bleats), and a
  // long, calm fade as the camera pulls out over their new home. 27 bars, played once.
  finale: {
    bpm: 72, root: 62, scale: MINOR, gain: 0.6, reverb: 0.55, echo: { beats: 0.75, feedback: 0.3, mix: 0.2 }, fadeIn: 1.5,
    tracks: [
      // chords, two bars each: the climb (Dm Bb Gm A), the build (Dm Bb F C Gm A), the climax
      // (F C Dm Bb), home (Bb F C F, F held), fading away
      { inst: 'pad', oct: 0, vol: 0.18, chord: [0, 2, 4], cres: [0, 96, 0.5, 1], pat:
        fit(n(1, 32) + n(6, 32) + n(4, 32) + n(5, 32) + n(1, 16) + n(6, 16) + n(3, 16) + n(7, 16) + n(4, 16) + n(5, 16) + n(3, 16) + n(7, 16) + n(1, 16) + n(6, 16) + n(6, 32) + n(3, 32) + n(7, 32) + n(3, 48) + r(16), 432) },
      { inst: 'drone', oct: -1, vol: 0.12, cres: [0, 200, 0.4, 1], pat: fit(n(1, 128) + n(1, 96) + r(208), 432) },
      // the lonely flute, climbing
      { inst: 'flute', oct: 1, vol: 0.16, pan: 0.2, pat:
        fit(r(16) + '5___4_3_2___1___' + r(16) + '3___4_5_6___5___' + r(16) + '4___3_2_1___2___' + r(16) + '2___3_4_5_______' + r(304), 432) },
      // the build: toms, slow then rolling; a bass pulse; a horn calling
      { inst: 'tom', oct: 0, vol: 0.28, pan: -0.15, cres: [128, 224, 0.15, 1], pat:
        fit(r(128) + '1.......1.......' + '1.......1...5...' + '1...1...1...5...' + '1...1...5.5.5...' + '1.1.1.1.5.5.5.5.' + '1.1.5.5.8.8.5555' + r(192), 432) },
      { inst: 'bass', oct: -1, vol: 0.36, cres: [128, 224, 0.4, 1], pat:
        fit(r(128) + '1.1.1.1.1.1.1.1.6.6.6.6.6.6.6.6.3.3.3.3.3.3.3.3.7.7.7.7.7.7.7.7.4.4.4.4.4.4.4.4.5.5.5.5.5.5.5.5.' + '3.3.3.3.3.3.3.3.7.7.7.7.7.7.7.7.1.1.1.1.1.1.1.1.6.6.6.6.6.6.6.6.' + r(160), 432) },
      { inst: 'horn', oct: 0, vol: 0.2, pan: 0.25, pat: fit(r(128) + n(5, 8) + n(6, 8) + n(8, 16) + n(6, 8) + n(5, 8) + n(3, 16) + n(5, 8) + n(7, 8) + n(9, 16) + n(8, 32) + r(240), 432) },
      { inst: 'snare', vol: 0.18, cres: [192, 224, 0.2, 1], pat: fit(r(192) + 'o...o...o.o.o.o.' + 'oooooooooooooooo' + r(16) + '....o.......o...' + r(16) + '....o.......o.o.' + r(176), 432) },
      { inst: 'swell', vol: 0.14, pat: fit(r(192) + n('x', 32) + r(208), 432) },
      // the climax: a crash, brass, the melody up high
      { inst: 'crash', vol: 0.34, pat: fit(r(224) + 'x' + r(31) + 'x' + r(175), 432) },
      { inst: 'brass', oct: 0, vol: 0.28, chord: [0, 2, 4], pat: fit(r(224) + n(3, 12) + r(4) + n(7, 12) + r(4) + n(1, 12) + r(4) + n(6, 12) + r(4) + r(368 - 224 + 0 - 64), 432) },
      { inst: 'horn', oct: 1, vol: 0.2, pan: -0.2, pat: fit(r(224) + n(3, 8) + n(5, 8) + n(7, 8) + n(8, 8) + n(9, 12) + n(8, 4) + n(7, 16) + n(8, 16) + n(6, 16) + n(5, 32) + r(80) + r(56), 432) },
      // Jeremy and his Mum, bleating together
      { inst: 'bleat', oct: 0, vol: 0.45, pat: fit(r(272) + n(5, 10) + r(2) + n(8, 3) + n(5, 9) + r(8) + n(3, 12) + r(388 - 304), 432) },
      // home: bells and a gentle flute in the major, fading
      { inst: 'glass', oct: 1, vol: 0.06, pan: 0.4, p: 0.8, cres: [320, 432, 1, 0.2], pat: fit(r(304) + '3.......5.......7.......5.......3.......5.......7.......a.......' + '3.......5.......7.......5.......' + r(32), 432) },
      { inst: 'flute', oct: 1, vol: 0.13, pan: -0.25, cres: [320, 432, 1, 0.3], pat: fit(r(320) + '7___5_3_5_______' + '6___5_4_3_______' + '5___3_2_3_______' + '7___8___a_______' + n(8, 32) + r(16) + r(16), 432) },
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
