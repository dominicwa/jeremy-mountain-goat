// Touch controls, drawn over the game on a touch screen: a stick on the left (aim on a ledge,
// turn in the air, up opens his legs and down curls him up), walk buttons above it, and on the
// right Jump (hold for power), Use and Switch for the power-ups, Look Ahead, and Pause at the
// top. They show once the screen is touched, while he's being played; after a fall only Jump
// and Pause stay, and a tap anywhere on the game counts too (`tapPressed`).
import { h } from '../ui/menu.js';

export function createTouch(root) {
  const stick = h('div', { class: 'tc-stick' }, h('div', { class: 'tc-knob' }));
  const btn = (cls, label) => h('button', { class: 'tc-btn ' + cls, type: 'button' }, label);
  const jump = btn('tc-jump', 'Jump');
  const use = btn('tc-use', 'Use');
  const cycle = btn('tc-cycle', '⇄');
  const look = btn('tc-look', '👁');
  const walkL = btn('tc-walk tc-walkl', '◀');
  const walkR = btn('tc-walk tc-walkr', '▶');
  const pause = btn('tc-pause', 'II');
  const layer = h('div', { class: 'touch hidden' }, stick, walkL, walkR, jump, use, cycle, look, pause);
  root.append(layer);

  const held = { jump: false, walkL: false, walkR: false, survey: false };
  const pressed = { jump: false, use: false, cycle: false, pause: false, tap: false };
  let sx = 0, sy = 0, stickId = null, used = false, shown = false, fallen = false;

  const knob = stick.firstChild;
  function moveStick(e) {
    const r = stick.getBoundingClientRect();
    const R = r.width / 2;
    let dx = (e.clientX - (r.left + R)) / R, dy = (e.clientY - (r.top + R)) / R;
    const d = Math.hypot(dx, dy);
    if (d > 1) { dx /= d; dy /= d; }
    // a little dead zone in the middle
    sx = Math.abs(dx) < 0.15 ? 0 : dx; sy = Math.abs(dy) < 0.25 ? 0 : -dy;
    knob.style.transform = `translate(${dx * R * 0.6}px, ${dy * R * 0.6}px)`;
  }
  const on = (el, ev, fn) => el.addEventListener(ev, fn, { passive: false });
  on(stick, 'pointerdown', (e) => { e.preventDefault(); stickId = e.pointerId; stick.setPointerCapture(e.pointerId); moveStick(e); });
  on(stick, 'pointermove', (e) => { if (e.pointerId === stickId) moveStick(e); });
  const endStick = (e) => { if (e.pointerId !== stickId) return; stickId = null; sx = sy = 0; knob.style.transform = ''; };
  on(stick, 'pointerup', endStick); on(stick, 'pointercancel', endStick);

  // a button held (jump, walking, looking) or tapped (use, switch, pause)
  function hold(el, name, edge) {
    on(el, 'pointerdown', (e) => { e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('down'); if (name) held[name] = true; if (edge) pressed[edge] = true; });
    const up = () => { el.classList.remove('down'); if (name) held[name] = false; };
    on(el, 'pointerup', up); on(el, 'pointercancel', up);
  }
  hold(jump, 'jump', 'jump');
  hold(walkL, 'walkL'); hold(walkR, 'walkR'); hold(look, 'survey');
  hold(use, null, 'use'); hold(cycle, null, 'cycle'); hold(pause, null, 'pause');
  // no long-press menus or double-tap zoom on the controls
  on(layer, 'contextmenu', (e) => e.preventDefault());

  // a tap on the game itself (not a control or a menu)
  const touched = (e) => { if (e.pointerType !== 'touch') return; used = true; if (e.target && e.target.tagName === 'CANVAS' && root.contains(e.target)) pressed.tap = true; };
  window.addEventListener('pointerdown', touched, true);

  return {
    /** The touch controls now, with taps since the last call. */
    read() {
      const r = { sx, sy, ...held, jumpPressed: pressed.jump, usePressed: pressed.use, cyclePressed: pressed.cycle, pausePressed: pressed.pause, tapPressed: pressed.tap };
      r.any = stickId !== null || Object.values(held).some(Boolean) || Object.values(pressed).some(Boolean);
      for (const k in pressed) pressed[k] = false;
      return r;
    },
    /** Shows them (if the screen's been touched) while he's played; `hasPower` shows Use and
     *  Switch. `fell`: he's down, so only Jump (to try again) and Pause. */
    show(play, hasPower, many, fell = false) {
      const want = (play || fell) && used;
      if (fell !== fallen) { fallen = fell; layer.classList.toggle('fallen', fell); }
      if (want !== shown) { shown = want; layer.classList.toggle('hidden', !want); if (!want) { stickId = null; sx = sy = 0; knob.style.transform = ''; for (const k in held) held[k] = false; } }
      use.classList.toggle('off', !hasPower); cycle.classList.toggle('off', !many);
    },
    get used() { return used; },
    stop() { window.removeEventListener('pointerdown', touched, true); layer.remove(); },
  };
}
