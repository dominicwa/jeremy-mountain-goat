// Controls, from a gamepad (standard mapping) or the keyboard, into one input record.
//
// Gamepad: left stick left/right aims a jump on the ground and turns him in the air, up/down
// opens his legs out or curls him up; A jumps (hold for power); LT / RT walk along a ledge;
// Y looks ahead; X uses a power-up and RB picks which; Start pause; Back starts the level again.
// Keyboard: arrow keys as the stick, Space jump, A / D walk, Tab look ahead, P or Esc pause,
// E use a power-up, Q pick which, R start the level again, ` the Tuning panel; all but T and the menu keys
// can be changed (ACTIONS). Touch: the controls on the screen (touch.js).

const DEAD = 0.18;

// The keyboard's controls, each changeable in Settings (Change Controls). Each has its key;
// a few keep a second that can't be changed (Esc pauses too). Menus always take the arrows,
// Enter and Escape as well.
export const ACTIONS = [
  ['left', 'Aim Left / Turn Left', 'ArrowLeft', 'Left stick ←'],
  ['right', 'Aim Right / Turn Right', 'ArrowRight', 'Left stick →'],
  ['up', 'Open Legs (in the air) / Note Arc Out', 'ArrowUp', 'Left stick ↑'],
  ['down', 'Curl Up (in the air) / Note Arc In', 'ArrowDown', 'Left stick ↓'],
  ['jump', 'Jump (hold for power)', 'Space', 'A'],
  ['walkL', 'Walk Left Along a Ledge', 'KeyA', 'LT'],
  ['walkR', 'Walk Right Along a Ledge', 'KeyD', 'RT'],
  ['use', 'Use Power-Up', 'KeyE', 'X'],
  ['cycle', 'Switch Power-Up', 'KeyQ', 'RB'],
  ['survey', 'Look Ahead', 'Tab', 'Y'],
  ['pause', 'Pause', 'KeyP', 'Start'],
  ['restart', 'Restart Level', 'KeyR', 'Back'],
];
const EXTRA = { pause: ['Escape'] };
export const DEFAULT_KEYS = Object.fromEntries(ACTIONS.map(([id, , key]) => [id, key]));

/** A key's name to show: Space, ←, A, Tab. */
export function keyName(code) {
  if (!code) return '—';
  const arrows = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' };
  if (arrows[code]) return arrows[code];
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return 'Num ' + code.slice(6);
  if (code === 'Escape') return 'Esc';
  return code.replace(/(Left|Right)$/, ' $1').replace(/^Arrow/, '');
}

/** The controls as rows for the help table: what, keyboard key(s), gamepad. */
export function keyHelp(keys = DEFAULT_KEYS) {
  const n = (id) => keyName(keys[id]);
  return [
    ['Aim (on a ledge)', `${n('left')} / ${n('right')}`, 'Left stick ← / →'],
    ['Jump (hold for power)', n('jump'), 'A'],
    ['Open Legs / Curl Up (in the air)', `${n('up')} / ${n('down')}`, 'Left stick ↑ / ↓'],
    ['Turn (in the air)', `${n('left')} / ${n('right')}`, 'Left stick ← / →'],
    ['Walk Along a Ledge', `${n('walkL')} / ${n('walkR')}`, 'LT / RT'],
    ['Use Power-Up', n('use'), 'X'],
    ['Switch Power-Up', n('cycle'), 'RB'],
    ['Look Ahead', n('survey'), 'Y'],
    ['Pause', n('pause'), 'Start'],
    ['Restart Level', n('restart'), 'Back'],
  ];
}
export const KEY_HELP = keyHelp();

export function createInput(target = window, touch = null) {
  const down = new Set();
  const pressedKeys = new Set(); // keys that went down since the last read
  let keys = { ...DEFAULT_KEYS };
  let capture = null; // waiting for a key to set a control to
  const onKey = (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
    const k = e.code;
    if (capture && e.type === 'keydown') { e.preventDefault(); const c = capture; capture = null; c(k); return; }
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k) || Object.values(keys).includes(k)) e.preventDefault();
    if (e.type === 'keydown') { if (!down.has(k)) pressedKeys.add(k); down.add(k); }
    else down.delete(k);
  };
  const onBlur = () => down.clear();
  target.addEventListener('keydown', onKey);
  target.addEventListener('keyup', onKey);
  window.addEventListener('blur', onBlur);

  let prevPad = {};
  let pad = null;
  let lastSource = 'keys';

  function readPad() {
    const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()) : [];
    pad = pads.find((p) => p && p.connected) || null;
    if (!pad) return null;
    const b = (i) => (pad.buttons[i] ? pad.buttons[i].value || (pad.buttons[i].pressed ? 1 : 0) : 0);
    const ax = (i) => { const v = pad.axes[i] || 0; return Math.abs(v) < DEAD ? 0 : Math.sign(v) * (Math.abs(v) - DEAD) / (1 - DEAD); };
    return {
      left: b(6), right: b(7),
      jump: b(0) > 0.5,
      sx: ax(0), sy: -ax(1), ry: -ax(3),
      survey: b(3) > 0.5,
      pause: b(9) > 0.5, restart: b(8) > 0.5,
      up: b(12) > 0.5, down: b(13) > 0.5, dleft: b(14) > 0.5, dright: b(15) > 0.5,
      ok: b(0) > 0.5, back: b(1) > 0.5,
      use: b(2) > 0.5, cycle: b(5) > 0.5,
    };
  }

  /** The controls now, with edges (…Pressed) since the last call. */
  function read() {
    const k = (...codes) => codes.some((c) => down.has(c));
    const kp = (...codes) => codes.some((c) => pressedKeys.has(c));
    // a control's key (and any second it keeps)
    const K = (id) => k(keys[id], ...(EXTRA[id] || []));
    const KP = (id) => kp(keys[id], ...(EXTRA[id] || []));
    const p = readPad() || {};
    const t = touch ? touch.read() : {};
    if (t.any) lastSource = 'touch';
    const any = Object.values(p).some((v) => v === true || v > 0.3);
    if (any) lastSource = 'pad';
    if (pressedKeys.size) lastSource = 'keys';
    const edge = (name) => !!p[name] && !prevPad[name];
    const r = {
      left: Math.max(p.left || 0, K('walkL') || t.walkL ? 1 : 0),
      right: Math.max(p.right || 0, K('walkR') || t.walkR ? 1 : 0),
      jump: !!p.jump || K('jump') || !!t.jump,
      jumpPressed: edge('jump') || KP('jump') || !!t.jumpPressed,
      sx: (p.sx || 0) + (t.sx || 0) + (K('right') ? 1 : 0) - (K('left') ? 1 : 0),
      sy: (p.sy || 0) + (t.sy || 0) + (K('up') ? 1 : 0) - (K('down') ? 1 : 0),
      survey: !!p.survey || K('survey') || !!t.survey,
      pausePressed: edge('pause') || KP('pause') || !!t.pausePressed,
      tapPressed: !!t.tapPressed,
      restartPressed: edge('restart') || KP('restart'),
      tuningPressed: kp('Backquote'),
      usePressed: edge('use') || KP('use') || !!t.usePressed,
      cyclePressed: edge('cycle') || KP('cycle') || !!t.cyclePressed,
      okPressed: edge('ok') || kp('Enter', 'Space'),
      backPressed: edge('back') || kp('Escape'),
      upPressed: edge('up') || kp('ArrowUp'),
      downPressed: edge('down') || kp('ArrowDown'),
      leftPressed: edge('dleft') || kp('ArrowLeft'),
      rightPressed: edge('dright') || kp('ArrowRight'),
      anyPressed: pressedKeys.size > 0 || Object.keys(p).some((n) => p[n] === true && !prevPad[n]),
      source: lastSource,
    };
    // for scrolling a menu's text: the right stick always; the d-pad, left stick and arrow keys
    // when there's nothing else for them to do (menuY, up positive)
    r.scrollY = p.ry || 0;
    r.menuY = (p.up || k('ArrowUp') ? 1 : 0) - (p.down || k('ArrowDown') ? 1 : 0) || p.sy || 0;
    r.sx = Math.max(-1, Math.min(1, r.sx));
    r.sy = Math.max(-1, Math.min(1, r.sy));
    prevPad = p;
    pressedKeys.clear();
    return r;
  }

  function rumble(strong = 0.6, ms = 180) {
    try {
      const act = pad && pad.vibrationActuator;
      if (act && act.playEffect) act.playEffect('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, strong), weakMagnitude: Math.min(1, strong / 2) });
    } catch { /* not supported */ }
  }

  function stop() {
    target.removeEventListener('keydown', onKey);
    target.removeEventListener('keyup', onKey);
    window.removeEventListener('blur', onBlur);
  }

  return {
    read, rumble, stop, hasPad: () => !!pad,
    /** The keyboard's controls: { action: key code }, any left out as they come. */
    setKeys(k) { keys = { ...DEFAULT_KEYS, ...(k || {}) }; },
    get keys() { return keys; },
    /** The next key pressed goes to fn(code), and nowhere else. */
    captureKey(fn) { capture = fn; },
    get capturing() { return !!capture; },
  };
}
