// The Tuning panel: every slider in TUNING_TABS, in tabs. Changes apply at once (the
// mountains when rebuilt) and are saved in localStorage.
import { TUNING_TABS, DEFAULTS, TERRAIN, EASY, HARD, GOAT, CAMERA } from '../config.js';
import { h } from './menu.js';

const KEY = 'jeremy-mountain-goat.tuning';
const TARGETS = { TERRAIN, EASY, HARD, GOAT, CAMERA };

export function loadTuning() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    for (const [name, obj] of Object.entries(TARGETS)) {
      for (const [k, v] of Object.entries(saved[name] || {})) if (k in obj && typeof v === 'number') obj[k] = v;
    }
  } catch { /* no storage */ }
}

export function saveTuning() {
  const out = {};
  for (const [name, obj] of Object.entries(TARGETS)) {
    const diff = {};
    for (const k of Object.keys(obj)) if (obj[k] !== DEFAULTS[name][k]) diff[k] = obj[k];
    out[name] = diff;
  }
  try { localStorage.setItem(KEY, JSON.stringify(out)); } catch { /* no storage */ }
}

/** Builds the panel; onRebuild() is called to rebuild the mountains. */
export function createTuning(root, onRebuild) {
  const panel = h('div', { class: 'tuning hidden' });
  root.append(panel);
  let tab = 0;
  const fmt = (v, step) => (step >= 1 ? String(Math.round(v)) : v.toFixed(Math.min(5, Math.max(0, -Math.floor(Math.log10(step))))));

  function render() {
    const t = TUNING_TABS[tab];
    const tabs = h('div', { class: 'tabs' }, TUNING_TABS.map((x, i) => h('button', { class: i === tab ? 'on' : '', onclick: () => { tab = i; render(); } }, x.name)));
    const rows = t.items.map(([key, label, min, max, step]) => {
      const out = h('span', { class: 'val' }, fmt(t.target[key], step));
      const input = h('input', { type: 'range', min, max, step, value: t.target[key] });
      input.addEventListener('input', () => {
        t.target[key] = parseFloat(input.value);
        out.textContent = fmt(t.target[key], step);
        saveTuning();
      });
      return h('label', { class: 'row' }, h('span', { class: 'name' }, label), input, out);
    });
    const actions = h('div', { class: 'actions' },
      t.rebuild ? h('button', { onclick: () => onRebuild() }, 'Rebuild Level') : null,
      t.rebuild ? h('button', { onclick: () => { TERRAIN.seed = 1 + Math.floor(Math.random() * 9999); saveTuning(); render(); onRebuild(); } }, 'New Seed') : null,
      h('button', { onclick: () => { for (const [k] of t.items) t.target[k] = DEFAULTS[t.key][k]; saveTuning(); render(); if (t.rebuild) onRebuild(); } }, 'Reset Tab'),
      h('button', { onclick: () => toggle(false) }, 'Close'));
    panel.replaceChildren(h('div', { class: 'head' }, 'Tuning'), tabs, h('div', { class: 'rows' }, rows), actions);
  }
  function toggle(on = panel.classList.contains('hidden')) {
    panel.classList.toggle('hidden', !on);
    if (on) render();
  }
  return { toggle, get open() { return !panel.classList.contains('hidden'); }, render };
}
