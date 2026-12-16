// A small overlay menu: a title, some text, and buttons that a mouse, the keyboard or a
// gamepad's d-pad and A button can choose from.

export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
  return el;
}

export function createMenu(root) {
  const layer = h('div', { class: 'overlay hidden' });
  root.append(layer);
  let scrollAcc = 0, buttons = [], adjusts = [], focus = 0, open = false, onFocus = null, close = null, back = null;
  const ended = () => { if (close) { const c = close; close = null; c(); } };

  /** items: [label, fn, cls, adjust]; adjust(dir), if given, is what left and right do on
   *  that button (dir -1 or 1) instead of moving between buttons. A null fn shows a button that can't be chosen (a locked level). */
  function show(content, items, opts = {}) {
    ended(); // opts.close: called when this menu gives way to another, or hides
    const all = items.map(([label, fn, cls], i) => h('button', {
      class: cls || false, disabled: fn ? false : 'disabled',
      onclick: () => fn && fn(), onmouseenter: () => fn && setFocus(buttons.indexOf(all[i])),
    }, label));
    buttons = all.filter((b, i) => items[i][1]);
    adjusts = items.filter((it) => it[1]).map((it) => it[3] || null);
    // the title stays at the top and the buttons at the bottom; only what's between scrolls
    const kids = [content].flat().filter(Boolean);
    const head = kids[0] && /^H[12]$/.test(kids[0].tagName) ? kids.shift() : null;
    layer.replaceChildren(h('div', { class: 'card' + (opts.grid ? ' wide' : '') + (opts.cls ? ' ' + opts.cls : '') },
      head ? h('div', { class: 'card-head' }, head) : null,
      kids.length ? h('div', { class: 'card-body' }, kids) : null,
      // opts.foot: the last few buttons kept still below the rest, which scroll (a long list)
      opts.foot ? h('div', { class: 'buttons list' }, all.slice(0, -opts.foot)) : null,
      h('div', { class: 'buttons' + (opts.grid ? ' grid' : '') }, opts.foot ? all.slice(-opts.foot) : all)));
    layer.classList.remove('hidden');
    open = true;
    // opts.mount(all) may move buttons elsewhere (pins on a map); opts.onFocus(button) hears focus moving
    onFocus = opts.onFocus || null;
    // Esc or the gamepad's B: the menu's Back (or Resume), or opts.back
    const bi = items.findIndex(([label]) => label === 'Back' || label === 'Resume');
    back = opts.back || (bi >= 0 ? items[bi][1] : null);
    close = opts.close || null;
    if (opts.mount) opts.mount(all);
    setFocus(Math.max(0, opts.focus || 0));
  }
  function hide() { layer.classList.add('hidden'); open = false; buttons = []; adjusts = []; ended(); }
  function setFocus(i) {
    if (!buttons.length) return;
    focus = (i + buttons.length) % buttons.length;
    buttons.forEach((b, k) => b.classList.toggle('focus', k === focus));
    if (buttons[focus].scrollIntoView) buttons[focus].scrollIntoView({ block: 'nearest' });
    if (onFocus) onFocus(buttons[focus]);
  }
  /** Gamepad and keyboard navigation, each frame. */
  function nav(inp, dt = 1 / 60) {
    if (!open || !buttons.length) return;
    // a card whose text is longer than it: the right stick scrolls it, and with only one
    // button to choose (How to Play), up and down do too
    const body = layer.querySelector('.card-body');
    if (body && body.scrollHeight > body.clientHeight + 1) {
      const y = inp.scrollY || (buttons.length === 1 ? inp.menuY || 0 : 0);
      scrollAcc -= y * 900 * dt;
      const px = Math.trunc(scrollAcc);
      if (px) { body.scrollTop += px; scrollAcc -= px; }
    }
    const adj = adjusts[focus];
    if (adj && (inp.leftPressed || inp.rightPressed)) { adj(inp.leftPressed ? -1 : 1); return; }
    if (inp.upPressed || inp.leftPressed) setFocus(focus - 1);
    if (inp.downPressed || inp.rightPressed) setFocus(focus + 1);
    if (inp.okPressed) buttons[focus].click();
    else if (inp.backPressed && back) back();
  }
  return { show, hide, nav, get open() { return open; } };
}
