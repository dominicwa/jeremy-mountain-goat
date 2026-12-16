// The game: mounts into a container with start(container), returns { stop }. Runs the
// simulation at a fixed 120 Hz, follows Jeremy with the camera, turns what happens into
// sounds, dust, blood and words, and keeps the levels and menus.
import { TICK, TERRAIN, GOAT, CAMERA, SCORE, UNITS_PER_M, LEVEL_COUNT, levelParams, POWER, BOMB } from './config.js';
import { POWERUPS, offer } from './powerups.js';
import { usePower, canUse, stopLadder } from './sim/powers.js';
import { drawHeat, drawCrater, drawSkeleton, emit as emitBomb } from './render/bomb.js';
import { drawPowersBack, drawPowersFront, drawGolf, setPowersLevel } from './render/powers.js';
import { drawMumPhoto, MUM_PHOTOS } from './render/mum.js';
import { CHAPTERS, CHAPTER_COUNT, hasHazard } from './chapters.js';
import { generate } from './sim/terrain.js';
import { createGoat, stepGoat, respawn, kill, knock } from './sim/goat.js';
import { createAnimals, stepAnimals, resetAnimals } from './sim/animals.js';
import { createInput, keyHelp, keyName, ACTIONS, DEFAULT_KEYS } from './input/input.js';
import { createTouch } from './input/touch.js';
import { createAudio } from './audio/synth.js';
import { createMusic } from './audio/music.js';
import { SONGS } from './audio/songs.js';
import { createTerrainRenderer } from './render/terrain.js';
import { createScene, clock } from './render/scene.js';
import { createFx } from './render/fx.js';
import { createBody } from './render/body.js';
import { createWorld } from './render/world.js';
import { createMenu, h } from './ui/menu.js';
import { createTuning, loadTuning } from './ui/tuning.js';
import { LOGO } from './ui/logo.js';
import { animateLogo } from './ui/logohead.js';
import { createFinale } from './render/finale.js';
import { createOpening } from './render/opening.js';
import { iconURL } from './render/icons.js';
import { drawHead } from './render/art.js';
import { createMap } from './ui/map.js';
import { uiScale } from './ui/scale.js';
import { postcard } from './render/postcard.js';
import { createScoreboard } from './net/scoreboard.js';

const SETTINGS_KEY = 'jeremy-mountain-goat.settings';
const SAVE_KEY = 'jeremy-mountain-goat.progress';
const DEATH_LINES = [
  'Jeremy has gone to the great meadow in the sky.',
  'A tragic end for a noble goat.',
  'The mountain wins this one.',
  'Jeremy will be sorely missed. By the vultures, mostly.',
  'Somewhere, a goat mother weeps.',
  'That is not how gravity works for goats. Or is it?',
  'Bits of Jeremy will be found for years.',
  'His heart was in it. Now it is in a different postcode.',
  'Jeremy is now several smaller goats.',
  'The eagles will eat well tonight.',
];
const STRANDED_LINES = [
  'Stranded at the bottom of the canyon.',
  'Jeremy is down in the trees, bleating sadly.',
  'Too low to climb out. Back up you go.',
];

export function start(container) {
  loadTuning();
  const canvas = document.createElement('canvas');
  container.append(canvas);
  const ctx = canvas.getContext('2d');
  const touch = createTouch(container);
  const input = createInput(window, touch);
  const audio = createAudio();
  const menu = createMenu(container);
  const scoreboard = createScoreboard();
  const tuning = createTuning(container, () => { build(); if (mode !== 'title') toPlay(); });

  // up to three journeys saved, in slots; `save` is the one being played
  const slots = loadSlots();
  let save = slots.list[slots.at] || blankSave();
  let inSlot = !!slots.list[slots.at]; // nothing's saved until a journey is started or picked
  const settings = loadSettings();
  audio.setMuted(settings.muted);
  const music = createMusic(audio, SONGS);
  music.setOn(settings.music); music.setVolume(settings.musicVol);
  input.setKeys(settings.keys);
  // the ending was once remembered for the whole game; now each journey remembers it
  if (settings.mum) {
    if (inSlot && !slots.list.some((x) => x && x.won)) { save.won = 1; writeSlots(); }
    delete settings.mum; storeSettings();
  }
  // where he's got to: chapter 1 to 8, level 1 to 10; unlocked counts levels from the start
  let chapter = Math.min(CHAPTER_COUNT, Math.floor((save.unlocked - 1) / LEVEL_COUNT) + 1);
  let level = save.unlocked - (chapter - 1) * LEVEL_COUNT;
  let ch = CHAPTERS[chapter - 1];
  let T, terr, scene, fx, body, goat, world, animals = [];
  let mode = 'title'; // title, play, pause, dead, stranded, done, finale, opening
  let finale = null; // the ending, while it plays
  let opening = null, afterOpening = null; // the opening, before a new journey, and what comes after it
  let finished = false; // at the flag: the level waits from then on
  let time = 0, deadT = 0, deathLine = '', deaths = [], craters = []; // craters: { x, y, a, t } where he came down as a bomb
  let stats = null;
  // a run: lives, the score and the power-ups held, carried from level to level until the lives
  // run out. Each level remembers how the run stood when it began, to start it again from.
  let run = save.run || newRun();
  let levelStart = null;
  const pendingNow = []; // power-ups that happen at once, waiting for him to be ready
  let score = 0, streak = 0, saving = false, visited = new Set(), sel = 0, choices = 0;
  const addPoints = (n) => {
    score += n; run.score += n;
    while (run.score >= run.next) { run.next += SCORE.powerEvery; choices++; }
  };
  let cam = { x: 0, y: 0, w: CAMERA.view };
  let trauma = 0, clockT = 0, idle = 0, lastTick = -1, munchT = 0, saidMunch = false;
  let acc = 0, last = performance.now(), raf = 0;
  const pending = { jump: false };
  let jumpLock = true; // the press that started play (Space or A) mustn't also start a jump
  let W = 1, H = 1, dpr = 1, frameDt = 0;

  function blankSave() { return { unlocked: 1, best: {}, scores: {}, run: null, bestRun: 0, mapAt: 0, at: Date.now() }; }
  function readSave(s) {
    return s && typeof s === 'object' ? { unlocked: Math.max(1, s.unlocked | 0), best: s.best || {}, scores: s.scores || {}, run: s.run && s.run.lives > 0 ? s.run : null, bestRun: s.bestRun | 0, mapAt: s.mapAt | 0, mum: s.mum | 0, won: s.won | 0, at: +s.at || 0 } : null;
  }
  function loadSlots() {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (s && Array.isArray(s.slots)) return { at: Math.min(2, Math.max(0, s.at | 0)), list: [0, 1, 2].map((i) => readSave(s.slots[i])) };
      // from before slots: the one journey goes in the first
      return { at: 0, list: [s && s.unlocked ? readSave(s) : null, null, null] };
    } catch { return { at: 0, list: [null, null, null] }; }
  }
  function newRun() { return { lives: SCORE.lives, score: 0, next: SCORE.powerEvery, inv: [] }; }
  function store() {
    save.run = run;
    if (!inSlot) return; save.at = Date.now();
    slots.list[slots.at] = save;
    writeSlots();
  }
  function writeSlots() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ at: slots.at, slots: slots.list })); } catch { /* no storage */ }
  }
  /** Plays the journey in slot i (a new one if `fresh`). */
  function useSlot(i, fresh) {
    slots.at = i; inSlot = true;
    save = fresh || !slots.list[i] ? blankSave() : slots.list[i];
    run = save.run || newRun();
    const c = Math.min(CHAPTER_COUNT, Math.floor((save.unlocked - 1) / LEVEL_COUNT) + 1);
    build(c, save.unlocked - (c - 1) * LEVEL_COUNT);
  }
  // a Pilot Server port with Exit Game on writes <meta name="pilot-exit" content="the arcade's address">
  const exitTo = typeof document !== 'undefined' ? document.querySelector('meta[name="pilot-exit"]')?.getAttribute('content') ?? null : null;
  function loadSettings() {
    // gore is off unless a Pilot Server's port turns it on (and then he's asked the first time)
    const goreOn = typeof document !== 'undefined' && !!document.querySelector('meta[name="pilot-gore"][content="on"]');
    // Bomb Pulls are off unless the player, or a Pilot Server's port, turns them on
    const bombOn = typeof document !== 'undefined' && !!document.querySelector('meta[name="pilot-bomb-pulls"][content="on"]');
    const d = { gore: goreOn, bombPulls: bombOn, shake: true, muted: false, music: true, musicVol: 0.1, musicSet: 2, goreAsked: !goreOn };
    try {
      const s = { ...d, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') };
      // the music started at 60% at first; it starts quieter now
      if (s.musicSet !== 2) { s.musicVol = 0.1; s.musicSet = 2; }
      return s;
    } catch { return d; }
  }
  function storeSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* no storage */ } }
  const index = (c = chapter, n = level) => (c - 1) * LEVEL_COUNT + n;
  const bestKey = (c = chapter, n = level) => `${TERRAIN.seed}:${c}:${n}`;
  const bestTime = (c = chapter, n = level) => save.best[bestKey(c, n)] || 0;
  const bestScore = (c = chapter, n = level) => save.scores[bestKey(c, n)] || 0;

  function build(c = chapter, n = level) {
    finished = false;
    chapter = c; level = n; ch = CHAPTERS[c - 1];
    const hazards = {};
    for (const k of Object.keys(ch.hazards)) hazards[k] = hasHazard(ch, k, n);
    // the snow creeps lower as a chapter goes on
    const snowline = (ch.terrain.snowline ?? TERRAIN.snowline) - (n - 1) * 0.015;
    T = generate({ ...TERRAIN, ...ch.terrain, snowline, style: ch.style, hazards }, levelParams(n, c));
    terr = createTerrainRenderer(T, ch);
    scene = createScene(T, ch);
    world = createWorld(T, ch, n);
    fx = createFx(T, { gore: () => (settings.gore ? CAMERA.gore : 0) });
    body = createBody(T, fx); setPowersLevel(T);
    body.onEvent = bodyEvent;
    goat = createGoat(T);
    body.reset(goat);
    animals = createAnimals(T, (ch.beasts || []).filter(([, from]) => n >= from).map(([k]) => k), T.level.difficulty || 0);
    time = 0; deaths = []; craters = [];
    stats = { top: 0, drop: 0, glide: 0, rolls: 0, jumps: 0, clean: 0 };
    score = 0; streak = 0; saving = false; choices = 0;
    visited = new Set([T.platforms[0]]); // no points for the ledge he starts on
    // things that last a level are gone at the start of the next, unless they were picked
    // after the last one ended (on its Level Complete card): those are for this one
    const fresh = [...(run.carry || [])];
    run.carry = [];
    run.inv = run.inv.filter((id) => {
      if (POWERUPS[id].keeps !== 'stage') return true;
      const i = fresh.indexOf(id);
      if (i >= 0) fresh.splice(i, 1);
      return i >= 0;
    });
    sel = Math.min(sel, Math.max(0, run.inv.length - 1));
    levelStart = { c, n, score: run.score, next: run.next, inv: [...run.inv] };
    store();
    cam = { x: goat.cx + 300, y: goat.cy - 100, w: CAMERA.view * 1.5 };
  }
  build();

  // --- menus ---------------------------------------------------------------------------
  function controlsTable() {
    return h('table', {}, h('tr', {}, h('th', {}, ''), h('th', {}, 'Keyboard'), h('th', {}, 'Gamepad')),
      keyHelp(input.keys).map(([what, k, p]) => h('tr', {}, h('td', {}, what), h('td', {}, h('span', { class: 'key' }, k)), h('td', {}, h('span', { class: 'key' }, p)))));
  }
  function logo() {
    const d = h('div', { class: 'logo-wrap' }); d.innerHTML = LOGO;
    // he sings along with the title song; once the journey's done, his Mum is with him
    animateLogo(d, { clock: () => (settings.muted || !settings.musicVol ? null : music.position('intro')), mum: slots.list.some((x) => x && x.won) });
    return d;
  }
  const where = (c = chapter, n = level) => `${CHAPTERS[c - 1].name} · Level ${n}`;
  function showTitle() {
    mode = 'title';
    if (!settings.goreAsked) { showGoreQuestion(); return; }
    const any = slots.list.some(Boolean);
    menu.show([logo(), h('p', { class: 'sub tagline' }, 'Leap. Glide. Survive.')], [
      ['Start Game', startGame],
      ['Continue', any ? () => showSlots() : null],
      ...(scoreboard.online ? [['Scoreboard', () => showScoreboard(showTitle)]] : []),
      ['How to Play', showHelp],
      ['Settings', () => showSettings(showTitle)],
      // served by a Pilot Server whose port shows it: back to the Pilot Arcade
      ...(exitTo != null ? [['Exit Game', () => { location.href = new URL(exitTo || '/', location.href).href; }, 'exit']] : []),
    ], { cls: 'title', focus: any ? 1 : 0 });
  }
  /** A new journey, in the first empty slot; with none empty, pick one to start over in. */
  function startGame() {
    const i = slots.list.indexOf(null);
    if (i < 0) { showSlots(true); return; }
    useSlot(i, true); store();
    startOpening(() => showJourney(showTitle));
  }
  /** The saved journeys: pick one to carry on (or, `fresh`, to start over in). */
  function showSlots(fresh = false, armed = -1) {
    const items = slots.list.map((s, i) => {
      const where = s ? `${CHAPTERS[Math.min(CHAPTER_COUNT, Math.floor((s.unlocked - 1) / LEVEL_COUNT) + 1) - 1].name} · Level ${(s.unlocked - 1) % LEVEL_COUNT + 1}` : 'Empty';
      const pts = s && s.run ? ` · ${s.run.score.toLocaleString()} Points` : '';
      const label = [h('b', {}, `Journey ${i + 1}`), h('span', { class: 'slot-where' }, armed === i ? 'Press Again to Start Over' : where + pts)];
      if (!fresh) return [label, s ? () => { useSlot(i); store(); showJourney(showTitle); } : null, 'slot'];
      // starting over in a slot that has a journey: press twice
      return [label, !s || armed === i ? () => { useSlot(i, true); store(); startOpening(() => showJourney(showTitle)); } : () => showSlots(true, i), 'slot' + (armed === i ? ' armed' : '')];
    });
    items.push(['Back', showTitle]);
    menu.show([h('h2', {}, fresh ? 'Start Over in Which Slot?' : 'Continue Your Journey'),
      fresh ? h('p', { class: 'sub' }, 'All three slots have a journey in them. Starting over in one wipes it.') : null],
    items, { cls: 'title', focus: armed >= 0 ? armed : Math.max(0, fresh ? 0 : slots.list.findIndex(Boolean)) });
  }
  /** The first time: blood and guts, or not? */
  function showGoreQuestion() {
    const pick = (on) => () => { settings.gore = on; settings.goreAsked = true; storeSettings(); showTitle(); };
    menu.show([
      logo(),
      h('h2', {}, 'Before You Play'),
      h('p', {}, 'When Jeremy falls, things can get messy: blood, broken bones, bits flying off. Do you want the gore?'),
      h('p', { class: 'sub' }, 'You can change this any time in Settings.'),
    ], [['Gore On', pick(true), 'big'], ['Gore Off', pick(false), 'big']]);
  }
  const reached = (d) => (d && CHAPTERS[d.chapter - 1] ? `${CHAPTERS[d.chapter - 1].name} · Level ${d.level}` : '');
  const runTable = (rows, ranked) => h('table', { class: 'board' }, h('tr', {}, h('th', {}, ''), ranked ? h('th', {}, 'Pilot') : null, h('th', {}, 'Score'), h('th', {}, 'Reached')),
    rows.map((r, i) => h('tr', { class: r.me ? 'me' : false }, h('td', {}, String(r.rank || i + 1)), ranked ? h('td', {}, r.name) : null, h('td', {}, r.score.toLocaleString()), h('td', {}, reached(r.detail || r)))));
  /** The scoreboard: the Pilot Server's (by week, month or all time) when there is one, and
   *  this browser's own best runs. */
  function showScoreboard(back, period = 'week') {
    const local = scoreboard.top();
    const mine = local.length ? runTable(local, false) : h('p', { class: 'sub' }, 'No runs yet. A run ends when Jeremy runs out of lives.');
    if (!scoreboard.online) { menu.show([h('h2', {}, 'Scoreboard'), mine], [['Back', back]]); return; }
    const p = scoreboard.pilot;
    const names = { week: 'This Week', month: 'This Month', all: 'All Time' };
    const board = h('div', { class: 'board-wrap' }, h('p', { class: 'sub' }, 'Loading…'));
    const items = Object.entries(names).map(([k, l]) => [l, () => showScoreboard(back, k), k === period ? 'on' : false]);
    items.push(p ? [`Sign Out (${p.name})`, () => { scoreboard.logout(); showScoreboard(back, period); }] : ['Sign In', () => showSignIn(() => showScoreboard(back, period))]);
    items.push(['Back', back]);
    menu.show([h('h2', {}, `Scoreboard · ${names[period]}`), board,
      h('p', { class: 'sub' }, p ? `Signed in as ${p.name}. Your runs go on this board.` : 'Sign in with your pilot name and code to put your runs on this board.')],
    items, { focus: Object.keys(names).indexOf(period) });
    scoreboard.board(period).then((b) => {
      if (!b.top) { board.replaceChildren(h('p', { class: 'sub' }, 'The scoreboard is unavailable just now.')); return; }
      const rows = [...b.top, ...(b.me ? [b.me] : [])];
      board.replaceChildren(rows.length ? runTable(rows, true) : h('p', { class: 'sub' }, `Nobody's on it yet${period === 'all' ? '' : ' ' + names[period].toLowerCase()}. Be the first!`));
    }).catch(() => board.replaceChildren(h('p', { class: 'sub' }, "Can't reach the server.")));
  }
  /** Sign in to the Pilot Server with a pilot name and Pilot Code; then `then(signedIn)`. */
  function showSignIn(then, note = '') {
    const name = h('input', { type: 'text', maxlength: '16', placeholder: 'Pilot name', autocomplete: 'username', value: scoreboard.pilot?.name || '' });
    const code = h('input', { type: 'password', maxlength: '64', placeholder: 'Pilot Code', autocomplete: 'current-password' });
    const msg = h('p', { class: 'sub msg' }, note);
    let busy = false;
    const go = async () => {
      if (busy) return;
      busy = true; msg.textContent = 'Signing in…';
      try {
        const r = await scoreboard.login(name.value, code.value);
        const why = {
          wrong: "That code isn't right for that name.", short: 'A Pilot Code is 4 to 64 characters.', noname: 'Choose a pilot name.',
          locked: `Too many wrong codes. Try again ${r.until ? 'after ' + new Date(r.until).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'later'}.`,
          denied: r.text || "You can't sign in here.",
        }[r.state];
        if (why) { msg.textContent = why; busy = false; return; }
        if (r.state === 'new' || r.state === 'ok') { then(true, r.state === 'new' ? `${r.name} is yours now. Keep your code safe.` : `Welcome back, ${r.name}.`); return; }
        msg.textContent = 'Something went wrong. Try again.';
      } catch { msg.textContent = "Can't reach the server."; }
      busy = false;
    };
    for (const i of [name, code]) i.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); if (i === name) code.focus(); else go(); } });
    menu.show([
      h('h2', {}, 'Sign In'),
      h('p', { class: 'sub' }, 'Your pilot name and Pilot Code are the same in every game on this server (Biplanes 2026 too). A name nobody has yet becomes yours, with the code you choose.'),
      h('div', { class: 'fields' }, name, code), msg,
    ], [['Sign In', go, 'big'], ['Back', () => then(false)]]);
    setTimeout(() => (name.value ? code : name).focus(), 50);
  }
  function showHelp() {
    menu.show([
      h('h2', {}, 'How to Play'),
      h('p', {}, 'Swing the arrow round with left and right, hold Jump to charge, and let go. Too little or too much and he falls down the cracks.'),
      h('p', {}, 'In the air, up opens his legs to glide and down curls him up. Fall into a wind swirl opened out and it throws him back up.'),
      h('p', {}, 'Teetering on an edge or hanging off a lip? Tap Jump, fast. Clean landings, rolls in the air and long glides score more.'),
      h('p', {}, 'On a touch screen, the stick on the left aims and steers, and the buttons on the right jump and use power-ups. The keys can be changed in Settings.'),
      controlsTable(),
    ], [['Back', showTitle]], { cls: 'title' });
  }
  /** Jeremy's Journey: the world map, a pin at each place, Jeremy travelling to the chapter
   *  he's on, and the way on into it. From the pause menu, it goes back to the level. */
  function showJourney(back = showTitle, paused = false) {
    // where the journey's got to (paused: the level he's on)
    const cu = paused ? chapter : Math.min(CHAPTER_COUNT, Math.floor((save.unlocked - 1) / LEVEL_COUNT) + 1);
    const lv = paused ? level : save.unlocked - (cu - 1) * LEVEL_COUNT;
    const reached = cu;
    const from = Math.max(1, Math.min(reached, save.mapAt || 1));
    const map = createMap(CHAPTERS, { reached, from, done: () => { save.mapAt = reached; store(); } });
    CHAPTERS.forEach((c, i) => {
      const open = i < reached;
      const pin = h('span', { class: 'pin' + (open ? '' : ' locked') + (i === reached - 1 ? ' here' : '') },
        h('span', { class: 'pin-pic' }, open ? h('img', { src: postcard(c, 160, 100), alt: '' }) : '🔒'), h('span', { class: 'pin-num' }, String(i + 1)));
      map.place(pin, i);
    });
    const C = CHAPTERS[cu - 1];
    const done = lv - 1;
    const info = h('div', { class: 'map-info' }, h('img', { class: 'postcard', alt: '', src: postcard(C) }),
      h('div', {}, h('h3', {}, `${cu}. ${C.name}`), h('p', { class: 'sub' }, C.place),
        h('p', {}, `${C.blurb} ${done ? `Levels done: ${done} of ${LEVEL_COUNT}.` : ''}`)));
    const go = paused ? () => toPlay() : () => { audio.init(); abandon(); build(cu, lv); toPlay(); };
    const label = paused || done ? 'Continue Chapter' : cu === 1 ? 'Start the Journey' : 'Start Next Chapter';
    menu.show([h('h2', {}, "Jeremy's Journey"), map.el, info], [[label, go, 'big'], [back === showTitle ? 'Back to Main Menu' : 'Back', back]], { cls: 'wide map-card', close: map.stop });
    map.start();
  }
  function showSettings(back, focus = 0) {
    const on = (b) => (b ? 'On' : 'Off');
    const flip = (k, i) => () => { settings[k] = !settings[k]; storeSettings(); if (k === 'muted') audio.setMuted(settings.muted); showSettings(back, i); };
    menu.show([h('h2', {}, 'Settings')], [
      [`Gore: ${on(settings.gore)}`, flip('gore', 0)],
      [`Screen Shake: ${on(settings.shake)}`, flip('shake', 1)],
      [`Sound: ${on(!settings.muted)}`, flip('muted', 2)],
      ...musicItems((i) => showSettings(back, 3 + i)),
      [`Bomb Pulls: ${on(settings.bombPulls)}`, flip('bombPulls', 5)],
      ['Change Controls', () => showControls(() => showSettings(back, 6))],
      ['Save Data', () => showSaveData(() => showSettings(back, 7))],
      ['Back', back],
    ], { cls: 'title', foot: 1, focus });
  }
  /** Save Data: the three journeys, any of which can be wiped (press twice). The one being
   *  played can't be, while it's being played (Settings from Pause). */
  function showSaveData(back, armed = -1, focus = 0) {
    const playing = mode !== 'title' && inSlot ? slots.at : -1;
    const items = slots.list.map((s, i) => {
      const where = s ? `${CHAPTERS[Math.min(CHAPTER_COUNT, Math.floor((s.unlocked - 1) / LEVEL_COUNT) + 1) - 1].name} · Level ${(s.unlocked - 1) % LEVEL_COUNT + 1}` : 'Empty';
      const pts = s && s.run ? ` · ${s.run.score.toLocaleString()} Points` : '';
      const note = armed === i ? 'Press Again to Reset' : i === playing ? `${where} · Playing Now` : where + pts;
      const label = [h('b', {}, `Journey ${i + 1}`), h('span', { class: 'slot-where' }, note)];
      const fn = !s || i === playing ? null : armed === i ? () => { resetSlot(i); showSaveData(back, -1, i); } : () => showSaveData(back, i, i);
      return [label, fn, 'slot' + (armed === i ? ' armed' : '')];
    });
    items.push(['Back', back]);
    menu.show([h('h2', {}, 'Save Data'), h('p', { class: 'sub' }, 'Reset a journey to wipe its progress, points and best times. This can\'t be undone.')],
      items, { cls: 'title', focus: Math.max(0, items.slice(0, 3).filter((it) => it[1]).findIndex((it) => it === items[focus])) });
  }
  function resetSlot(i) {
    slots.list[i] = null;
    if (i === slots.at) { inSlot = false; save = blankSave(); run = newRun(); }
    writeSlots();
  }
  /** Change Controls: each keyboard control and its key; choose one, then press its new key. */
  function showControls(back, wait = null, note = '') {
    const items = ACTIONS.map(([id, what]) => [
      [h('span', { class: 'ctl-what' }, what), h('span', { class: 'key' }, wait === id ? 'Press a Key…' : keyName(input.keys[id]))],
      () => {
        if (input.capturing) return;
        showControls(back, id);
        input.captureKey((code) => {
          // Escape leaves it as it was
          if (code === 'Escape') { showControls(back); return; }
          const keys = { ...input.keys };
          // a key does one thing: whatever had it swaps to this one's old key
          const other = Object.keys(keys).find((k) => k !== id && keys[k] === code);
          if (other) keys[other] = keys[id];
          keys[id] = code;
          settings.keys = Object.fromEntries(Object.entries(keys).filter(([k, v]) => v !== DEFAULT_KEYS[k]));
          input.setKeys(settings.keys); storeSettings();
          showControls(back, null, other ? `${keyName(code)} was ${ACTIONS.find((a) => a[0] === other)[1]}: that has ${keyName(keys[other])} now.` : '');
        });
      }, 'ctl']);
    items.push(['Reset to Defaults', () => { settings.keys = {}; input.setKeys({}); storeSettings(); showControls(back); }]);
    items.push(['Back', () => { input.captureKey(null); back(); }]);
    menu.show([h('h2', {}, 'Change Controls'), h('p', { class: 'sub' }, note || 'Choose a control, then press its new key. Esc keeps it as it was. A gamepad and the touch screen work as they are.')],
      items, { cls: 'controls', foot: 2, focus: wait ? ACTIONS.findIndex((a) => a[0] === wait) : 0 });
  }
  // Music on or off, and its volume, for Settings
  function musicItems(again) {
    const setVol = (v) => {
      v = Math.round(Math.min(1, Math.max(0, v)) * 10) / 10;
      if (v === settings.musicVol) return;
      settings.musicVol = v; music.setVolume(v); storeSettings(); again(1);
    };
    return [
      [`Music: ${settings.music ? 'On' : 'Off'}`, () => { settings.music = !settings.music; music.setOn(settings.music); storeSettings(); again(0); }],
      // left and right step it by 10%; choosing it steps up, round from 100% to 0%
      [['Music Volume: ', h('span', { class: 'val' }, `${Math.round(settings.musicVol * 100)}%`)], () => setVol(settings.musicVol >= 0.995 ? 0 : settings.musicVol + 0.1), 'adjust', (d) => setVol(settings.musicVol + d * 0.1)],
    ];
  }
  function showPause() {
    mode = 'pause';
    menu.show([h('h2', {}, 'Paused'), h('p', { class: 'sub' }, where())], [
      ['Resume', () => toPlay()],
      ['Restart Level', () => toPlay(true)],
      ['Settings', () => showSettings(showPause)],
      // the journey's saved as the level began; he carries on from there
      ['Save & Exit', () => { abandon(); store(); showTitle(); }],
    ], { cls: 'title' });
  }
  function showDone() {
    mode = 'done';
    finished = true;
    const tops = T.platforms.length - 1;
    const bonus = Math.max(0, Math.round((SCORE.par * tops - time) * SCORE.timeBonus));
    addPoints(bonus);
    const prev = bestTime();
    const isBest = !prev || time < prev;
    if (isBest) save.best[bestKey()] = time;
    const prevScore = bestScore();
    if (score > prevScore) save.scores[bestKey()] = score;
    const lastLevel = chapter === CHAPTER_COUNT && level === LEVEL_COUNT;
    if (index() >= save.unlocked && !lastLevel) save.unlocked = index() + 1;
    // a life for every level done
    const extra = run.lives < SCORE.livesMax;
    if (extra) run.lives++;
    levelStart = null; // done: nothing to go back to
    store();
    const m = (u) => `${Math.round(u / UNITS_PER_M)} m`;
    const chapterDone = level === LEVEL_COUNT;
    const next = () => { build(chapter, level + 1); toPlay(); };
    const onward = () => showJourney(showTitle);
    menu.show([
      h('h2', {}, lastLevel ? 'Jeremy is on top of the world!' : chapterDone ? `${ch.name} conquered!` : `Level ${level} Complete`),
      h('p', { class: 'sub' }, [isBest ? (prev ? 'A new best time.' : 'Your first time across.') : `Best time: ${clock(prev)}.`, score > prevScore && prevScore ? ' A new high score for this level!' : '', extra ? ' An extra life!' : ''].join('')),
      h('div', { class: 'stats' },
        h('span', {}, 'Time'), h('b', {}, clock(time)),
        h('span', {}, 'Lives Lost'), h('b', {}, deaths.length),
        h('span', {}, 'Biggest Drop'), h('b', {}, m(stats.drop)),
        h('span', {}, 'Longest Glide'), h('b', {}, m(stats.glide)),
        h('span', {}, 'Clean Landings'), h('b', {}, stats.clean),
        h('span', {}, 'Rolls'), h('b', {}, stats.rolls),
        h('span', {}, 'Time Bonus'), h('b', {}, bonus),
        h('span', {}, 'This Level'), h('b', {}, score),
        h('span', {}, 'Score'), h('b', { class: 'score' }, run.score),
        h('span', {}, 'Lives'), h('b', { class: 'lives' }, ...livesIcons(run.lives))),
    ], [
      // the end of a chapter: one way on, to the map, where he walks on to the next one
      ...(lastLevel ? [['Into the Mist…', startFinale, 'big']]
        : chapterDone ? [[`On to ${CHAPTERS[chapter].name}`, () => (choices ? showChoice(onward) : onward()), 'big']]
        : [['Next Level', () => (choices ? showChoice(next) : next()), 'big'], ["Back to Jeremy's Journey", () => showJourney(showTitle)]]),
    ], { cls: 'even' });
    audio.fanfare();
    audio.bleat('yay');
    if (lastLevel) gameOver(true);
  }
  /** A little Jeremy for each life, as pictures for a card. */
  let headPic = null;
  function livesIcons(n) {
    if (!headPic) {
      const cv = document.createElement('canvas'); cv.width = 64; cv.height = 72;
      drawHead(cv.getContext('2d'), 32, 44, 16);
      headPic = cv.toDataURL('image/png');
    }
    return Array.from({ length: Math.min(n, 9) }, () => h('img', { src: headPic, alt: '', class: 'life' })).concat(n > 9 ? [`×${n}`] : []);
  }
  /** The ending: the top of the world, the mist, and someone waiting there. */
  function startFinale() {
    // this journey's been all the way: his Mum's in the title logo while it's saved
    if (inSlot) { save.won = 1; store(); }
    menu.hide();
    mode = 'finale';
    finale = createFinale();
  }
  /** The song for what's on screen. */
  function songNow() { return mode === 'title' ? 'intro' : mode === 'finale' ? 'finale' : mode === 'opening' ? opening.song : goat && goat.rainbow ? 'disco' : ch.id; }
  /** The opening: a picnic, a butterfly, the river, and the cows. Then `then`. */
  function startOpening(then) {
    menu.hide();
    mode = 'opening';
    opening = createOpening();
    afterOpening = then;
  }
  function endOpening() {
    opening = null;
    mode = 'title';
    const then = afterOpening; afterOpening = null;
    if (then) then();
  }
  function endFinale() {
    finale = null;
    showTitle();
  }
  /** Pick one of three power-ups; then carry on with `then`. */
  function showChoice(then = () => toPlay()) {
    choices = Math.max(0, choices - 1);
    mode = 'choose';
    const have = [...run.inv, ...pendingNow];
    if (!finished && goat) { if (goat.shaved) have.push('shaver'); if (goat.hat) have.push('bajo'); }
    const ids = offer(Math.random, SCORE.rareChance, run.lives, 2, have);
    audio.chime();
    const take = (id) => () => {
      const P = POWERUPS[id];
      if (id === 'life') run.lives = Math.min(SCORE.livesMax, run.lives + 1);
      else if (P.use === 'now') pendingNow.push(id);
      else {
        run.inv.push(id); sel = run.inv.length - 1;
        if (finished) (run.carry = run.carry || []).push(id); // picked between levels: for the next
      }
      store();
      audio.fanfare();
      if (choices) showChoice(then); else then();
    };
    // nothing left to offer (he holds them all): on he goes
    if (!ids.length) { then(); return; }
    // each card is the button: pick one
    menu.show([h('h2', {}, `${run.score.toLocaleString()} Points! Pick a Power-Up`)],
      ids.map((id) => [[
        h('img', { class: 'icon', src: iconURL(id), alt: '' }),
        POWERUPS[id].rare ? h('span', { class: 'tag' }, 'Rare') : null,
        h('b', {}, POWERUPS[id].name),
        h('span', { class: 'blurb' }, POWERUPS[id].blurb),
      ], take(id), 'power' + (POWERUPS[id].rare ? ' rare' : '')]), { grid: true, cls: 'choice' });
  }
  /** Out of lives (or at the top of the world): the run's over. */
  function gameOver(won = false) {
    const final = run.score, c = chapter, n = level;
    save.bestRun = Math.max(save.bestRun || 0, final);
    const posted = scoreboard.submit(final, c, n);
    run = newRun();
    // out of lives: back to the start of the chapter
    if (!won) save.unlocked = Math.min(save.unlocked, index(c, 1));
    store();
    if (won) return;
    mode = 'over';
    const online = h('p', { class: 'sub' }, scoreboard.online && final > 0 ? 'Putting it on the scoreboard…' : '');
    const say = (r) => {
      if (r.ok) online.textContent = `On the scoreboard${r.rank ? `: number ${r.rank} this week` : ''}.`;
      else if (r.error === 'login') online.textContent = 'Sign in to put it on the scoreboard.';
      else if (r.error === 'version') online.textContent = 'This server runs another version of the game, so it can\'t take this score.';
      else if (r.error === 'soon') online.textContent = 'Too soon after your last run for the scoreboard.';
      else if (r.error && r.error !== 'offline' && r.error !== 'none') online.textContent = "Couldn't put it on the scoreboard.";
      else online.textContent = '';
    };
    posted.then(say);
    const items = [
      [`Start ${ch.name} Again`, () => { build(chapter, 1); toPlay(); }, 'big'],
      ["Jeremy's Journey", () => showJourney(showTitle)],
      ['Scoreboard', () => showScoreboard(showTitle)],
      ['Title', showTitle],
    ];
    const card = () => [
      h('h2', {}, 'Game Over'),
      h('p', { class: 'sub' }, 'Jeremy is out of lives.'),
      h('p', { class: 'score' }, final.toLocaleString()),
      h('p', { class: 'sub' }, final >= save.bestRun ? 'Your best run yet!' : `Your best run: ${save.bestRun.toLocaleString()}`),
      online,
    ];
    // not signed in: sign in, and this run goes up after all
    const signIn = ['Sign In and Post', () => showSignIn((ok, note) => {
      menu.show(card(), items);
      if (ok) { online.textContent = note + ' Posting…'; scoreboard.post(final, c, n).then(say); }
    })];
    menu.show(card(), scoreboard.online && !scoreboard.pilot && final > 0 ? [items[0], signIn, ...items.slice(1)] : items);
  }
  // the Tuning panel: the ` key, or ?dev in the address
  try { if (new URLSearchParams(location.search).has('dev')) tuning.toggle(true); } catch { /* no address */ }
  function newSeed() { TERRAIN.seed = 1 + Math.floor(Math.random() * 9999); build(); }
  /** Leaving a level half done: the run goes back to how it stood when the level began. */
  function abandon() {
    if (levelStart && levelStart.c === chapter && levelStart.n === level) { run.score = levelStart.score; run.next = levelStart.next; run.inv = [...levelStart.inv]; }
  }
  /** The level from the start. */
  function restart() { abandon(); build(); }
  function toPlay(fresh = false) {
    if (fresh) restart();
    mode = 'play';
    menu.hide();
    jumpLock = true;
  }
  /** Back on the last ledge he stood on. */
  function tryAgain() {
    safeT = 0;
    respawn(goat, T);
    if (goat.home === T.platforms[0]) resetAnimals(animals);
    body.reset(goat);
    fx.clear();
    mode = 'play';
    jumpLock = true;
  }

  // --- what happened, as sound and spectacle -----------------------------------------------
  const dust = (snowy) => (snowy ? '#f3f7fb' : '#b7a58c');
  function shake(k) { trauma = Math.min(1, trauma + k); }
  let lastImpact = 0, safeT = 0, photo = null;
  const PHOTO_TIME = 3.2; // seconds Mum's photo is out, zooming in and back
  function onEvent(e) {
    if (e.impact) lastImpact = e.impact;
    switch (e.type) {
      case 'hoof':
        audio.hoof(e.strength, e.snowy);
        if (e.snowy) fx.puff(e.x, e.y, 1, dust(e.snowy), 20, 3);
        break;
      case 'charge': lastTick = 0; break;
      case 'jump':
        fx.puff(e.x, e.y, 4 + Math.round(e.charge * 6), dust(e.y > T.snowY(e.x)), 50 + e.charge * 60, 4);
        audio.bleat(e.charge > 0.8 ? 'yay' : 'hop');
        audio.whoosh(0.4 + e.charge);
        body.jolt(0, -80 * e.charge);
        stats.jumps++;
        break;
      case 'land': {
        const k = e.impact / e.safe;
        audio.thud(e.impact);
        fx.puff(e.x, e.y, 4 + Math.round(k * 10), dust(e.snowy), 60 + e.impact * 0.3, 5 + k * 4);
        body.jolt(0, -e.impact * 0.35);
        if (e.impact > 250) { shake(k * 0.4); input.rumble(k * 0.8, 120 + k * 150); }
        const drop = e.drop / UNITS_PER_M, glide = e.glide / UNITS_PER_M;
        const rolls = Math.floor(Math.abs(e.spin) / (Math.PI * 2) + 0.15);
        stats.drop = Math.max(stats.drop, e.drop);
        stats.glide = Math.max(stats.glide, e.glide);
        const said = [];
        let pts = 0;
        const fresh = e.p && !visited.has(e.p); // only a ledge he hasn't stood on scores
        if (e.p) visited.add(e.p);
        if (e.grab) said.push(['Grabbed It!', '#ffe27a']);
        else if (e.on && fresh) {
          pts += SCORE.landing;
          if (e.clean) {
            const mult = Math.min(SCORE.comboMax, 1 + SCORE.combo * streak);
            pts += Math.round(SCORE.clean * mult);
            streak++; stats.clean++;
            said.push([streak > 1 ? `Clean Landing ×${streak}` : 'Clean Landing', '#bff08f']);
            if (e.edge < GOAT.edgeWobble * 1.6) { pts += SCORE.closeCall; said.push(['Close Call!', '#ffe27a']); }
          } else { streak = 0; said.push([e.wobble ? 'Whoa, Whoa…' : 'Ooft', '#ffb3a8']); }
          if (rolls >= 1 && !e.wobble) {
            pts += SCORE.roll * rolls * rolls;
            stats.rolls += rolls;
            said.push([rolls === 1 ? 'Roll!' : rolls === 2 ? 'Double Roll!' : rolls === 3 ? 'Triple Roll!' : `${rolls}× Roll!`, '#ffe27a']);
          }
          if (e.airTime > SCORE.bigAirTime) { pts += SCORE.bigAir; said.push(['Big Air!', '#9fd8ff']); }
          if (glide > 20) { pts += Math.round(glide * SCORE.glide); said.push([`Glide ${Math.round(glide)} m`, '#fff']); }
          if (drop > 15) said.push([`Big Drop ${Math.round(drop)} m`, '#fff']);
        } else if (e.on) said.push([e.wobble ? 'Whoa, Whoa…' : '', '#ffb3a8']);
        if (pts) { addPoints(pts); said.push([`+${pts}`, '#fff3b0']); }
        said.filter(([t]) => t).forEach(([t, c], i) => fx.say(t, e.x, e.y + i * 40, c, i === 0 ? 1 : 0.85));
        if (e.wobble || e.grab) audio.bleat('uhoh');
        else if (rolls || glide > 20) audio.bleat('yay');
        else if (k > 0.75) audio.bleat('oof');
        break;
      }
      case 'pebble':
        fx.bits(e.x, e.y, 2 + Math.round(Math.random() * 2), '#7a7168', 60, 3);
        fx.puff(e.x, e.y, 1, '#b7a58c', 30, 3);
        audio.rattle(120 + Math.random() * 100);
        break;
      case 'recover':
        if (e.haul || saving) { addPoints(SCORE.saved); fx.say(e.haul ? `Hauled Up! +${SCORE.saved}` : `Saved It! +${SCORE.saved}`, goat.cx, goat.cy, '#bff08f', 0.9); }
        else fx.say('Phew!', goat.cx, goat.cy, '#bff08f', 0.8);
        saving = false;
        audio.bleat('grunt');
        break;
      case 'tap':
        saving = true;
        audio.bleat('grunt'); body.jolt(-goat.edgeDir * 120, 60);
        fx.puff(e.x, e.y, 2, dust(e.y > T.snowY(e.x)), 40, 3);
        break;
      case 'hang': audio.bleat('uhoh'); audio.thud(200); fx.say('Hang On!', e.x, e.y + 20, '#ffe27a', 0.9); streak = 0; break;
      case 'haul': audio.bleat('grunt'); body.jolt(0, 120); fx.bits(e.x, e.y - 6, 2, '#7a7168', 50, 2); break;
      case 'letgo': audio.bleat('scream'); break;
      case 'finish': showDone(); break;
      case 'stranded':
        audio.bleat('call');
        mode = 'stranded'; deadT = 0;
        loseLife();
        deathLine = STRANDED_LINES[Math.floor(Math.random() * STRANDED_LINES.length)];
        break;
      case 'tumble':
        audio.bleat(e.impact > 400 || e.why === 'slip' ? 'scream' : 'uhoh');
        audio.thud(Math.max(200, e.impact));
        shake(0.25 + Math.min(0.5, e.impact / 1500));
        input.rumble(0.7, 200);
        if (e.impact > GOAT.tumbleHurt) fx.blood(e.x, e.y, Math.round(e.impact / 30), 260);
        break;
      case 'knock':
        audio.rattle(e.impact);
        fx.puff(e.x, e.y, 2, '#b7a58c', 50, 4);
        fx.bits(e.x, e.y, 2 + Math.round(e.impact / 200), '#7a7168', e.impact * 0.3, 2);
        body.jolt((Math.random() - 0.5) * e.impact * 0.4, e.impact * 0.3);
        if (e.impact > GOAT.tumbleHurt) {
          fx.blood(e.x, e.y, Math.round(e.impact / 35), e.impact * 0.35);
          fx.stain(e.x, e.y, 3 + e.impact / 90, ...T.normalAt(e.x, e.y));
          if (e.impact > 600) audio.crunch(e.impact);
          shake(Math.min(0.5, e.impact / 2000));
          input.rumble(Math.min(1, e.impact / 900), 120);
        }
        break;
      case 'splat':
        audio.splat(e.impact); audio.crunch(e.impact * 1.5);
        fx.blood(e.x, e.y, Math.round(120 * fx.gore()), 600); fx.stain(e.x, e.y, 20, ...T.normalAt(e.x, e.y)); fx.stain(e.x + 24, e.y, 12, ...T.normalAt(e.x + 24, e.y)); fx.stain(e.x - 28, e.y, 10, ...T.normalAt(e.x - 28, e.y));
        shake(1); input.rumble(1, 500);
        break;
      case 'death':
        if (e.why !== 'crater') body.kill(Math.max(lastImpact, e.why === 'fall' ? 1250 : 900)); // a crater leaves only bones
        audio.bleat('death');
        mode = 'dead'; deadT = 0;
        deathLine = e.why === 'crater' ? 'Jeremy came down like a meteor. Pull up before the wind runs out!' : e.why === 'bear' ? 'Jeremy was eaten by a bear. Should have jumped sooner.' : e.why === 'leopard' ? 'The snow leopard got him. Keep moving!' : DEATH_LINES[Math.floor(Math.random() * DEATH_LINES.length)];
        deaths.push(goat.cx);
        streak = 0;
        loseLife();
        break;
      case 'bombDive': audio.whistle(); break;
      case 'bombPullStart': if (e.swirl) audio.blip(); break;
      case 'bombMiss': fx.say(e.why === 'short' ? 'Dive From Higher!' : e.why === 'early' ? 'Pulled Up Too Soon!' : 'Pulled Up Too Late!', e.x, e.y + 30, '#ffb3a8', 0.85); break;
      case 'bombPull':
        addPoints(e.pts); audio.blastOff(); shake(0.9); input.rumble(1, 700);
        banner = { text: 'BOMB PULL!', pts: e.pts, mult: 1, col: '#ff8a1c', t: clockT, shudder: true };
        fx.heat(e.x, e.y, goat.vx, goat.vy, 60, 1);
        break;
      case 'crater':
        audio.boom(); shake(1.2); input.rumble(1, 900);
        craters.push({ x: e.x, y: e.y, a: Math.atan2(e.ny, e.nx) - Math.PI / 2, t: clockT });
        fx.smoke(e.x, e.y, 40, 22); fx.heat(e.x, e.y, 0, -900, 80, 1);
        for (let i = 0; i < 30; i++) fx.puff(e.x, e.y, 1, '#6a5a48', 320, 8);
        break;
      case 'getup': audio.bleat('grunt'); break;
      case 'bird':
        audio.screech(); audio.bleat('scream');
        fx.bits(e.x, e.y, 10, e.kind === 'condor' ? '#26221f' : '#6e4724', 160, 3, 'feather');
        fx.say(e.kind === 'condor' ? 'Condor!' : 'Eagle!', e.x, e.y + 30, '#ffb3a8', 0.9);
        shake(0.35); input.rumble(0.7, 180); streak = 0;
        break;
      // the power-ups
      case 'chute': audio.flap(); fx.say('Parachute!', e.x, e.y + 40, '#fff3b0', 0.9); break;
      case 'chuteLand': audio.hoof(0.5, false); fx.say('Phew!', e.x, e.y + 30, '#bff08f', 0.8); break;
      case 'poop':
        audio.fart(); shake(0.3); input.rumble(0.8, 200);
        fx.poop(e.x, e.y, e.vx, e.vy);
        fx.say('Poop Boost!', e.x, e.y - 20, '#c98a4b', 0.9);
        break;
      case 'rocket': audio.rocket(true); fx.say('Rainbow Rocket!', e.x, e.y + 40, '#ffb3f0', 1); break;
      case 'rocketLand': audio.rocket(false); audio.hoof(0.6, false); break;
      case 'rocketOff': audio.rocket(false); dropPower('rocket'); fx.say('Off You Go!', e.x, e.y + 40, '#ffb3f0', 0.8); break;
      case 'rocketLoop': audio.rocket(false); audio.bleat('uhoh'); dropPower('rocket'); fx.say('Upside Down!', e.x, e.y + 40, '#ffb3f0', 1); fx.say('Land Back on It!', e.x, e.y - 10, '#fff3b0', 0.8); break;
      case 'rocketCatch': audio.rocket(true); audio.chime(); audio.bleat('yay'); fx.say('Caught It! ×2', e.x, e.y + 50, '#ffe27a', 1.2); shake(0.3); break;
      case 'rocketSpent': audio.rocket(false); dropPower('rocket'); fx.puff(e.x, e.y, 8, '#e0d8ff', 60, 6); break;
      case 'rocketAway': fx.say('Whoosh!', e.x, e.y + 30, '#ffb3f0', 0.8); break;
      case 'rocketGone': break;
      case 'rocketScore': {
        addPoints(e.pts);
        banner = { text: e.mult > 1 ? 'Super Rainbow' : 'Rainbow', pts: e.pts, mult: 1, rainbow: true, t: clockT };
        fx.say(`+${e.pts}`, e.x, e.y + 30, '#fff3b0', 1);
        audio.fanfare();
        break;
      }
      case 'rocketBurst':
        // an enormous cloud of coloured powder
        audio.rocket(false); audio.powder(); shake(0.6); input.rumble(0.7, 300);
        dropPower('rocket');
        { const RB = ['#ff4d4d', '#ff9f1c', '#ffe14d', '#5fdd6b', '#4db8ff', '#9b6bff', '#ff7ad9']; fx.powder(e.x, e.y, RB); for (const c of RB) fx.spark(e.x, e.y, 16, c); }
        break;
      case 'rainbow': audio.chime(); fx.say('Rainbow Coat!', e.x, e.y + 60, '#ffe27a', 1.3); fx.say('Disco Time!', e.x, e.y + 20, '#ff9ad5', 1); break;
      case 'arcOut': audio.blip(); break;
      case 'golfStart': audio.bajo(); fx.say('Fore!', e.x, e.y + 70, '#ffe27a', 1.4); break;
      case 'golfHit': audio.smack(); audio.meh(e.dur + 0.3); shake(0.5); input.rumble(0.8, 250); break;
      case 'golfLand': audio.skid(POWER.golfScreech); for (let i = 0; i < 6; i++) fx.puff(e.x - goat.facing * i * 6, e.y, 4, '#d8cdb8', 80, 7); break;
      case 'musico': {
        if (e.same) { audio.bleat('yay'); break; } // back on his own ledge: no bonus for that
        const pts = Math.round((e.len / UNITS_PER_M) * POWER.golfScore);
        addPoints(pts); visited.add(e.p); audio.fanfare();
        banner = { text: 'Musico Bono!', pts, mult: 1, col: '#ffe27a', t: clockT };
        fx.say('Musico Bono!', e.x, e.y + 60, '#ffe27a', 1.2);
        for (let i = 0; i < 8; i++) fx.note(e.x + (Math.random() - 0.5) * 90, e.y + Math.random() * 50);
        break;
      }
      case 'golfCrash': audio.bleat('oof'); audio.thud(Math.min(1400, e.impact)); shake(0.5); audio.dunDunDun(0.25); break;
      case 'golfScoop': audio.bajo(); break;
      case 'golfBack': audio.bleat('call'); break;
      case 'poopLoop':
        addPoints(POWER.poopLoop);
        banner = { text: 'Poopy Loopy!', pts: POWER.poopLoop, mult: 1, col: '#c98a4b', t: clockT };
        audio.poopJingle(); fx.say('Poopy Loopy!', e.x, e.y + 50, '#c98a4b', 1.2);
        break;
      case 'drink': audio.splash(120); fx.say('Glug Glug Glug…', e.x, e.y + 60, '#bff08f', 1.2); break;
      case 'frog': audio.bleat('hop'); audio.splash(200); fx.say('Ribbit!', e.x, e.y + 60, '#7ddc6b', 1.2); shake(0.3); break;
      case 'trip': audio.thud(220); audio.bleat('uhoh'); fx.say(['Oops, My Tongue!', 'Trip!', 'Tongue Twister!'][Math.floor(Math.random() * 3)], e.x, e.y + 50, '#ff9ad5', 0.8); break;
      case 'love': break;
      case 'ladder': audio.clank(); fx.say(e.ok ? 'Stop It on Green!' : 'Too Far to Reach…', e.x, e.y + 50, '#ffffffcc', 0.9); break;
      case 'heli': fx.say('Help Is on Its Way!', e.x, e.y + 40, '#fff3b0', 1.2); audio.bleat('uhoh'); break;
      case 'heliRope': audio.whoosh(0.6); break;
      case 'heliLift': audio.bleat('hop'); fx.say('Up We Go!', e.x, e.y + 40, '#bff08f', 0.9); break;
      case 'rescued': audio.hoof(0.5, false); audio.chime(); fx.say('Rescued!', e.x, e.y + 30, '#bff08f', 1); break;
      case 'rung': audio.clank(0.3); break;
      case 'ladderReach': audio.clank(1); fx.say('It Reaches!', e.x, e.y + 40, '#bff08f', 0.9); break;
      case 'ladderOff': {
        // across a new ledge on it: half a landing's points at its slowest, three times at its fastest
        if (e.p && !visited.has(e.p)) {
          const k = (e.fast - 1) / Math.max(0.01, POWER.ladderFast - 1);
          const pts = Math.round((SCORE.landing + SCORE.clean) * (POWER.ladderScore[0] + (POWER.ladderScore[1] - POWER.ladderScore[0]) * k));
          addPoints(pts);
          fx.say(k > 0.66 ? 'Speedy Ladder!' : 'Over the Ladder', e.x, e.y + 40, '#bff08f', 0.9);
          fx.say(`+${pts}`, e.x, e.y, '#fff3b0', 0.85);
        }
        visited.add(e.p);
        break;
      }
      case 'ladderFall':
        audio.bleat('uhoh');
        if (e.broke) { audio.crunch(500); fx.bits(e.x, e.y, 14, '#8a5a2b', 160, 3); }
        fx.say(e.broke ? 'Too Long! It Snapped!' : e.zone === 'red' ? 'Too Short!' : 'It Slipped!', e.x, e.y + 40, '#ffb3a8', 0.9);
        break;
      case 'ladderLost': audio.rattle(300); dropPower('ladder'); break;
      case 'busk': audio.bajo(); fx.say('¡Ándale!', e.x, e.y + 60, '#ffe27a', 1); break;
      case 'clop': audio.hoof(0.4, false); if (e.beat % 2) fx.note(goat.cx + (Math.random() - 0.5) * 60, goat.cy + 30); break;
      case 'buskEnd': audio.bleat('yay'); fx.say('¡Olé!', e.x, e.y + 60, '#ffe27a', 1); break;
      // the summit's animals
      case 'roar':
        audio.roar(e.kind === 'leopard');
        fx.say(e.angry ? 'Grrr…' : e.kind === 'leopard' ? 'HISSS!' : 'ROAAAR!', e.x, e.y + 60, '#ff8a6a', e.angry ? 0.7 : 1.2);
        if (!e.angry) { shake(0.3); input.rumble(0.5, 300); }
        break;
      case 'maul':
        audio.roar(e.kind === 'leopard'); audio.crunch(900); audio.splat(800);
        fx.blood(e.x, e.y + 20, Math.round(80 * fx.gore()), 400); fx.stain(e.x, e.y, 14, ...T.normalAt(e.x, e.y));
        shake(1); input.rumble(1, 500);
        break;
      case 'butt': audio.thud(500); audio.bleat('uhoh'); fx.say('Headbutt!', e.x, e.y + 50, '#ffe27a', 1); shake(0.4); input.rumble(0.7, 200); streak = 0; break;
      case 'milk': fx.milk(e.x + e.dir * 4, e.y, e.dir * Math.min(260, 80 + e.dist * 1.6), 160); if (Math.random() < 0.08) audio.splash(60); break;
      case 'shave': audio.shaver(); fx.bits(e.x, e.y, 40, '#f4f1ea', 160, 3); fx.say('Bzzzzzt!', e.x, e.y + 40, '#ffd0d0', 1); break;
      case 'safe':
        audio.chime();
        if (e.why === 'notes') { fx.say('Saved by the Music!', e.x, e.y + 30, '#ffe27a', 1); for (let i = 0; i < 6; i++) fx.note(e.x + (Math.random() - 0.5) * 80, e.y + Math.random() * 40); }
        else fx.say('Safe Landing', e.x, e.y + 30, '#bff08f', 0.9);
        safeT = 1;
        break;
    }
  }
  let poopReady = 0, poopWas = true; // when the poopy pill can go again (and was it ready)
  // the bonus on the HUD: the rocket's flight as it goes, or one just won ({ text, pts, t })
  let banner = null;
  function bannerNow() {
    const R = goat.ride || (goat.rk && goat.rk.ride);
    if (R) return { text: 'Rainbow', pts: Math.round(R.t * POWER.rocketScore) * R.mult, mult: R.mult, rainbow: true };
    if (!banner) return null;
    const age = clockT - banner.t;
    if (age > 2.5) { banner = null; return null; }
    return { ...banner, pop: Math.max(0, 1 - age * 4), alpha: Math.min(1, (2.5 - age) * 2) };
  }
  function dropPower(id) {
    const i = run.inv.indexOf(id);
    if (i >= 0) run.inv.splice(i, 1);
    sel = Math.min(sel, Math.max(0, run.inv.length - 1));
  }
  /** The Power button: uses the power-up picked, if it can be used now. */
  function power() {
    const id = run.inv[sel];
    if (goat.state === 'ladder') { const ev = []; stopLadder(goat, ev); for (const e of ev) onEvent(e); return; }
    if (!id || goat.state === 'rocket') return;
    // the poopy pill needs a moment between goes
    if (id === 'poop' && clockT < poopReady) { fx.say('Not Yet…', goat.cx, goat.cy + 40, '#ffffffcc', 0.6); return; }
    const ev = [];
    if (usePower(goat, id, T, GOAT, ev)) {
      if (POWERUPS[id].keeps === 'once') dropPower(id);
      if (id === 'poop') poopReady = clockT + POWER.poopCool;
      // Mum's photo: the next of the five comes out to fill the screen
      if (id === 'mum') { photo = { i: (save.mum || 0) % MUM_PHOTOS, t: 0 }; save.mum = (save.mum || 0) + 1; store(); audio.chime(); }
      for (const e of ev) onEvent(e);
    } else {
      const P = POWERUPS[id];
      fx.say(P.when === 'air' ? 'In the Air Only' : P.when === 'ledge' ? 'Stand on a Ledge' : 'Not Now', goat.cx, goat.cy + 40, '#ffffffcc', 0.7);
    }
  }
  function loseLife() {
    run.lives = Math.max(0, run.lives - 1);
    store();
  }
  function bodyEvent(e) {
    if (e.type === 'crunch') { audio.crunch(e.impact); audio.splat(e.impact * 0.6); shake(Math.min(0.6, e.impact / 1800)); input.rumble(Math.min(1, e.impact / 1000), 150); }
    else if (e.type === 'snap') { audio.crunch(e.impact * 1.4); fx.say(['Crack!', 'Snap!', 'Crunch!', 'Pop!'][Math.floor(Math.random() * 4)], e.x, e.y, '#ffb3a8', 0.8); }
    else if (e.type === 'burst') { audio.splat(e.impact * 1.4); fx.say('Splurt!', e.x, e.y, '#ff8a8a', 1); }
    else if (e.type === 'eye') { audio.pop(); }
    else if (e.type === 'flop') { audio.thud(e.impact * 0.5); }
  }

  // --- the camera ----------------------------------------------------------------------
  /** The next ledge in the direction he's facing, and the canyon before it if there is one. */
  function ahead() {
    const p = goat.home;
    if (!p) return null;
    const i = T.platforms.indexOf(p);
    const q = T.platforms[i + goat.facing];
    return q || null;
  }
  function camera(dt, survey) {
    const c = body.dead ? body.centre : { x: goat.cx, y: goat.cy };
    const fx0 = c.x, fy0 = c.y;
    let w, tx, ty;
    if (body.dead) { w = CAMERA.view * 0.6; tx = fx0; ty = fy0 + 30; }
    else if (goat.state === 'air' || goat.state === 'tumble' || goat.state === 'chute' || goat.state === 'rocket') {
      const speed = Math.hypot(goat.vx, goat.vy);
      const gy = T.groundAt(fx0, fy0, fy0 - 4000);
      const height = typeof gy === 'number' ? fy0 - gy : 4000;
      w = CAMERA.view + speed * CAMERA.speedZoom + height * CAMERA.airZoom;
      tx = fx0 + goat.vx * 0.35;
      ty = fy0 + Math.max(-0.25, Math.min(0.15, goat.vy * 0.0003)) * w - Math.min(height, 1500) * 0.2;
    } else if (goat.state === 'rescue') {
      // the rescue: him and the helicopter, and the ledge it's taking him back to
      const H = goat.heli;
      const x0 = Math.min(fx0, H.x, H.phase === 'in' ? fx0 : H.tx), x1 = Math.max(fx0, H.x, H.phase === 'in' ? fx0 : H.tx);
      const span = Math.max(x1 - x0, H.y - fy0 + 200);
      w = Math.max(CAMERA.view, Math.min(span * 1.4 + 300, 2600));
      tx = (x0 + x1) / 2; ty = (fy0 + H.y) / 2;
    } else {
      // on a ledge: frame him and where he's jumping to (a whole canyon, if that's next)
      const q = ahead();
      w = CAMERA.view;
      tx = fx0 + goat.facing * w * 0.15; ty = fy0 + 60;
      if (q && !goat.stranded) {
        const qx = (q.x0 + q.x1) / 2, qy = q.y;
        const span = Math.abs(qx - fx0);
        w = Math.max(CAMERA.view, span * 1.5 + 300);
        tx = (fx0 + qx) / 2; ty = (fy0 + qy) / 2 - (span > 1000 ? span * 0.12 : 0);
      }
    }
    w = Math.min(CAMERA.maxView, w);
    if (survey) { w = CAMERA.surveyView; tx = fx0 + goat.facing * w * 0.3; ty = fy0; }
    const k = 1 - Math.exp(-dt * (survey ? 3 : CAMERA.follow));
    const kw = 1 - Math.exp(-dt * (survey ? 3 : w > cam.w ? 2.2 : 1.1));
    cam.x += (tx - cam.x) * k;
    cam.y += (ty - cam.y) * k;
    cam.w += (w - cam.w) * kw;
  }

  // --- the loop ------------------------------------------------------------------------
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(1, Math.round(canvas.clientWidth * dpr));
    H = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    // the HUD's and the menus' size, in proportion to the window
    const k = uiScale(W / dpr, H / dpr);
    U = k * dpr;
    if (k !== uiK) { uiK = k; container.style.setProperty('--ui', k.toFixed(3)); }
  }
  let U = 1, uiK = 0;

  const idleInput = { left: 0, right: 0, jump: false, jumpPressed: false, sx: 0, sy: 0 };
  function frame(nowMs) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (nowMs - last) / 1000);
    last = nowMs;
    resize();
    const inp = input.read();
    if (inp.anyPressed || touch.used) audio.init();
    touch.show(mode === 'play' && !menu.open, run.inv.length > 0, run.inv.length > 1);
    music.want(songNow());
    if (inp.tuningPressed) tuning.toggle();
    // the opening and the ending play on their own; Pause, Back or OK skips on
    const film = mode === 'finale' ? finale : mode === 'opening' ? opening : null;
    if (film) {
      if (inp.pausePressed || inp.backPressed || inp.okPressed) film.skip();
      film.step(dt);
      for (const e of film.events()) {
        if (e.type === 'hoof') audio.hoof(e.k ?? 0.6);
        else if (e.type === 'thud') audio.thud(e.k);
        else if (e.type === 'splash') audio.splash(e.k);
        else if (e.type === 'chime') audio.chime();
        else if (e.type === 'bleat') audio.bleat(e.kind);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      film.draw(ctx, W, H);
      if (film.done) { if (film === finale) endFinale(); else endOpening(); }
      return;
    }
    if (menu.open) menu.nav(inp, dt);
    else if ((mode === 'play' || mode === 'dead' || mode === 'stranded') && inp.pausePressed) showPause();
    if ((mode === 'play' || mode === 'dead' || mode === 'stranded') && inp.restartPressed) toPlay(true);

    // the game waits while Mum's photo is out
    if (photo) {
      photo.t += dt;
      // a press puts it away early
      if (photo.t > 0.8 && photo.t < PHOTO_TIME - 0.45 && (inp.jumpPressed || inp.okPressed || inp.usePressed)) photo.t = PHOTO_TIME - 0.45;
      if (photo.t > PHOTO_TIME) {
        photo = null;
        // back in his pocket: hearts all round
        audio.bleat('hop');
        fx.say('Love You, Mum!', goat.cx, goat.cy + 60, '#ff7aa8', 1.4);
        for (let i = 0; i < 14; i++) fx.heart(goat.cx + (Math.random() - 0.5) * 90, goat.cy + Math.random() * 50);
        jumpLock = true;
      }
    }
    // the game waits while a photo's out, and once he's at the flag (nothing can go wrong after)
    const running = mode !== 'pause' && !finished && !photo;
    if (running) {
      acc += dt;
      // presses wait for the next tick (a fast screen can draw a frame with none)
      if (jumpLock && !inp.jump) jumpLock = false;
      pending.jump = !jumpLock && (pending.jump || inp.jumpPressed);
      while (acc >= TICK) {
        acc -= TICK;
        const ev = [];
        const control = mode === 'play' && goat.state !== 'safe' ? { ...inp, jump: inp.jump && !jumpLock, jumpPressed: pending.jump } : idleInput;
        pending.jump = false;
        goat.bombs = !!settings.bombPulls;
        stepGoat(goat, control, T, GOAT, TICK, ev);
        if (mode === 'play') stepAnimals(animals, goat, T, TICK, ev, (why) => kill(goat, ev, why), (vx, vy) => knock(goat, vx, vy, ev));
        for (const e of ev) onEvent(e);
        body.step(TICK, GOAT.gravity, goat);
        world.stepCritters(TICK, goat);
        fx.step(TICK, GOAT.gravity);
      }
      if (mode === 'play' || mode === 'dead' || mode === 'stranded') time += dt;
      if (mode === 'dead' || mode === 'stranded') {
        deadT += dt;
        if (deadT > 1.2 && (inp.jumpPressed || inp.okPressed)) { if (run.lives > 0) tryAgain(); else gameOver(); }
      }
      if (safeT > 0 && (safeT -= dt) <= 0) tryAgain();
      if (mode === 'play') {
        if (inp.usePressed) power();
        if (inp.cyclePressed && run.inv.length) { sel = (sel + 1) % run.inv.length; audio.clank(0.2); }
      }
      if (mode === 'play') progress(dt);
    }
    clockT += dt;
    emitBomb(fx, goat, craters, clockT, dt);
    // the poopy pill's back: a blip
    const pillReady = clockT >= poopReady;
    if (pillReady && !poopWas && run.inv.includes('poop') && mode === 'play') { audio.blip(); fx.say('Pill Ready!', goat.cx, goat.cy + 50, '#e0b07a', 0.6); }
    poopWas = pillReady;
    trauma = Math.max(0, trauma - dt * 1.4);
    camera(dt, mode === 'play' && inp.survey);
    sounds();
    frameDt = dt;
    draw(inp);
  }

  function progress(dt) {
    const air = goat.state === 'air' || goat.state === 'tumble';
    const sp = air ? Math.hypot(goat.vx, goat.vy) : Math.abs(goat.vs);
    if (goat.state !== 'tumble') stats.top = Math.max(stats.top, sp);
    // ticks as the jump charges
    if (goat.charging) {
      const n = Math.floor(goat.charge * 10);
      if (n !== lastTick) { lastTick = n; audio.beat(true, goat.charge * 0.8); }
    }
    // a power-up to happen at once, or one to choose, when he's ready
    if (goat.state === 'stand' && !goat.charging) {
      if (pendingNow.length) { const ev = []; if (usePower(goat, pendingNow[0], T, GOAT, ev)) pendingNow.shift(); for (const e of ev) onEvent(e); }
      else if (choices) { showChoice(); return; }
    }
    // standing about: he calls out now and then, and on grass he has a bite to eat
    let grazing = false;
    if (goat.state === 'stand' && !goat.charging && mode === 'play') {
      idle += dt;
      const tuft = idle > 2.5 ? world.grassAt(goat.x + goat.facing * 18) : null;
      if (tuft) {
        grazing = true;
        munchT -= dt;
        if (munchT <= 0 && body.graze > 0.8) {
          munchT = 0.7 + Math.random() * 0.5;
          tuft.bite = Math.min(1, tuft.bite + 0.25);
          audio.munch();
          fx.bits(tuft.x, tuft.y + 4, 2, '#7fae55', 40, 1.5);
          if (!saidMunch) { saidMunch = true; fx.say('Munch!', goat.cx, goat.cy + 20, '#bff08f', 0.7); }
        }
      } else if (idle > 6) { idle = -4 - Math.random() * 6; audio.bleat('call'); }
    } else idle = 0;
    body.graze += ((grazing ? 1 : 0) - body.graze) * Math.min(1, dt * (grazing ? 3 : 10));
  }

  let windK = 0, gustK = 0;
  function sounds() {
    const air = goat.state === 'air' || goat.state === 'tumble';
    const sp = air ? Math.hypot(goat.vx, goat.vy) : 0;
    windK += ((air ? sp / 1000 : 0) - windK) * 0.1;
    let g = 0;
    for (const s of T.gusts) {
      const d = Math.hypot((goat.cx - s.x) / s.r, (goat.cy - s.y) / s.h);
      g = Math.max(g, (s.strength / 1800) * Math.max(0, 1 - d / 3));
    }
    gustK += (g - gustK) * 0.05;
    const on = mode !== 'pause' && mode !== 'title';
    audio.update(on ? windK : 0, on ? gustK : 0, 0);
    // the helicopter: loud as it comes overhead; its downwash raising dust under it
    const H = goat.heli;
    audio.heli(on && H ? Math.max(0, 1 - Math.hypot(H.x - goat.cx, H.y - goat.cy) / 1400) : 0);
    if (on && H && goat.state === 'rescue' && !goat.hung && H.y - goat.y < 260 && Math.random() < 0.5) {
      fx.spray(H.x + (Math.random() - 0.5) * 120, goat.y + 2, 1, 120);
    }
  }

  function draw(inp) {
    const z = Math.max(W, H * 1.6) / cam.w;
    const amp = (settings.shake ? CAMERA.shake : 0) * trauma * trauma * Math.min(W, H) * 0.04;
    const ox = amp * (Math.sin(clockT * 47) + Math.sin(clockT * 83) * 0.5), oy = amp * (Math.cos(clockT * 53) + Math.sin(clockT * 71) * 0.5);
    const view = { x: cam.x - ox / z, y: cam.y + oy / z, w: cam.w };
    const sx = (x) => (x - view.x) * z + W / 2;
    const sy = (y) => (view.y - y) * z + H / 2;
    scene.sky(ctx, W, H, view, () => world.far(ctx, W, H, view));
    scene.swirls(ctx, sx, sy, z, clockT, view, goat.love);
    terr.draw(ctx, view, z, W, H, 7);
    fx.drawStains(ctx, sx, sy, z, view);
    world.back(ctx, sx, sy, z, view, clockT);
    world.beasts(ctx, sx, sy, z, animals, clockT);
    scene.markers(ctx, sx, sy, z, clockT);
    if (mode === 'play') scene.aim(ctx, sx, sy, z, goat, clockT);
    drawPowersBack(ctx, sx, sy, z, goat, clockT, frameDt);
    drawGolf(ctx, sx, sy, z, goat, H, true);
    for (const c of craters) drawCrater(ctx, sx, sy, z, c, clockT);
    if (goat.skeleton) drawSkeleton(ctx, sx, sy, z, goat.skeleton, clockT - (craters.length ? craters[craters.length - 1].t : 0));
    else body.draw(ctx, sx, sy, z, goat);
    if (goat.bomb && !goat.dead) drawHeat(ctx, sx, sy, z, goat, clockT);
    drawPowersFront(ctx, sx, sy, z, goat, clockT);
    drawGolf(ctx, sx, sy, z, goat, H, false);
    // the poopy pill coming back: a ring by him filling up
    if (run.inv.includes('poop') && poopReady > clockT && !goat.dead) {
      const k = 1 - (poopReady - clockT) / POWER.poopCool, X = sx(goat.cx + goat.facing * -34), Y = sy(goat.cy + 34), r = Math.max(7, 11 * z);
      ctx.fillStyle = 'rgba(16,28,40,0.55)'; ctx.beginPath(); ctx.arc(X, Y, r + 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c98a4b'; ctx.beginPath(); ctx.moveTo(X, Y); ctx.arc(X, Y, r, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(X, Y, r + 2, 0, Math.PI * 2); ctx.stroke();
    }
    if (mode === 'play') scene.brink(ctx, sx, sy, z, goat, clockT, GOAT, inp.source === 'pad' ? 'A' : inp.source === 'touch' ? 'JUMP' : keyName(input.keys.jump).toUpperCase());
    world.front(ctx, sx, sy, z, view, goat.time);
    fx.draw(ctx, sx, sy, z);
    world.overlay(ctx, W, H, frameDt, view);
    fx.drawWords(ctx, sx, sy, z, W, U);
    if (mode !== 'title') {
      scene.minimap(ctx, W, H, goat, deaths, U);
      scene.hud(ctx, W, H, goat, {
        level, levels: LEVEL_COUNT, chapter: ch.name, time, score: run.score, streak, best: bestScore(), lives: run.lives, next: run.next,
        u: U, t: clockT, banner: bannerNow(), inv: run.inv.map((id) => ({ id, short: POWERUPS[id].short || POWERUPS[id].name, cool: id === 'poop' ? Math.max(0, poopReady - clockT) / POWER.poopCool : 0, left: id === 'poop' ? Math.max(0, poopReady - clockT) : 0 })), sel, selName: run.inv[sel] ? POWERUPS[run.inv[sel]].name : '', useKey: inp.source === 'pad' ? 'X' : inp.source === 'touch' ? 'Use' : keyName(input.keys.use), cycleKey: inp.source === 'pad' ? 'RB' : inp.source === 'touch' ? '⇄' : keyName(input.keys.cycle),
        survey: mode === 'play' && inp.survey,
      });
    }
    if (photo) {
      // out of his pocket to fill the screen, a look, and back
      const t = photo.t, out = Math.min(1, t / 0.35), back = Math.max(0, (t - (PHOTO_TIME - 0.45)) / 0.45);
      const ease = (u) => 1 - (1 - u) * (1 - u) * (1 - u);
      const k = ease(out) * (1 - ease(back));
      const full = Math.min(W * 0.62, H * 0.78 * 100 / 122);
      const jx = sx(goat.cx), jy = sy(goat.cy);
      ctx.fillStyle = `rgba(20,10,30,${0.45 * k})`; ctx.fillRect(0, 0, W, H);
      drawMumPhoto(ctx, jx + (W / 2 - jx) * k, jy + (H / 2 - jy) * k, Math.max(4, full * k), photo.i, (1 - k) * 0.6 - 0.04, clockT);
    }
    if ((mode === 'dead' || mode === 'stranded') && deadT > 0.8) {
      const s = 22 * U;
      ctx.textAlign = 'center';
      ctx.fillStyle = mode === 'dead' ? 'rgba(60,0,0,0.35)' : 'rgba(10,30,50,0.35)'; ctx.fillRect(0, H * 0.16, W, s * 4.2);
      ctx.font = `800 ${s * 1.3}px system-ui, sans-serif`; ctx.fillStyle = '#fff';
      ctx.fillText(deathLine, W / 2, H * 0.16 + s * 1.8);
      ctx.font = `600 ${s * 0.7}px system-ui, sans-serif`;
      const key = inp.source === 'pad' ? 'A' : inp.source === 'touch' ? 'Jump' : keyName(input.keys.jump);
      if (deadT > 1.2) ctx.fillText(run.lives > 0 ? `${run.lives} ${run.lives === 1 ? 'life' : 'lives'} left. Press ${key} to try again from the last ledge` : `No lives left. Press ${key}`, W / 2, H * 0.16 + s * 3.2);
    }
  }

  showTitle();
  raf = requestAnimationFrame(frame);
  const onVis = () => { if (document.hidden && mode === 'play') showPause(); };
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('resize', resize);
  // sound starts on the first gesture of any kind (a click, a tap, any key), in the event
  // itself so browsers allow it, and the music with it
  const wake = () => { audio.init(); music.want(songNow()); };
  const gestures = ['pointerdown', 'keydown', 'touchstart'];
  for (const e of gestures) window.addEventListener(e, wake, true);

  return {
    stop() {
      cancelAnimationFrame(raf);
      music.stop();
      input.stop();
      touch.stop();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('resize', resize);
      for (const e of gestures) window.removeEventListener(e, wake, true);
      container.replaceChildren();
    },
    // for the console and the smoke test
    get goat() { return goat; }, get terrain() { return T; }, get mode() { return mode; }, get level() { return level; }, get chapter() { return chapter; },
    get body() { return body; }, get world() { return world; }, get run() { return run; }, get animals() { return animals; },
    get music() { return music; },
    /** Other mountains: a new seed. */
    newSeed: () => newSeed(),
    /** Hands him power-up id, as if picked. */
    give: (id) => { if (POWERUPS[id].use === 'now') { if (id === 'life') run.lives++; else pendingNow.push(id); } else { run.inv.push(id); sel = run.inv.length - 1; } },
    use: () => power(),
    /** Opens a menu (for the screenshot scripts): title, journey, help, settings, controls, pause or choice. */
    show: (name) => ({ title: showTitle, journey: () => showJourney(showTitle), help: showHelp, settings: () => showSettings(showTitle), controls: () => showControls(showTitle), pause: showPause, choice: () => showChoice() })[name](),
    play: (c = chapter, n = level) => { audio.init(); build(c, n); toPlay(); },
    /** The ending, from the start (or `at` seconds in). */
    ending: (at = 0) => { audio.init(); startFinale(); if (at) { for (let s = 0; s < at; s += 0.05) finale.step(0.05); finale.events(); } },
    get finale() { return finale; },
    /** The opening, from the start (or `at` seconds in). */
    opening: (at = 0) => { audio.init(); startOpening(() => showJourney(showTitle)); if (at) { for (let s = 0; s < at; s += 0.05) opening.step(0.05); opening.events(); } },
    get film() { return opening || finale; },
    /** Stands him on platform i (for trying a spot out from the console). */
    teleport: (i) => {
      const p = T.platforms[Math.max(0, Math.min(T.platforms.length - 1, i))];
      goat.home = p; tryAgain();
      cam.x = goat.cx; cam.y = goat.cy; menu.hide();
    },
  };
}
