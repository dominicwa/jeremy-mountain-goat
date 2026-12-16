// The music: songs written as note data (src/audio/songs.js) and played live through
// synthesised instruments, with echo and a big reverb for the canyons. Nothing is loaded.
//
// A song is { bpm, root (MIDI note), scale (semitones), gain, reverb (0 to 1), echo
// { beats, feedback, mix }, tracks }. Each track is { inst, pat, oct, vol, pan, chord, p,
// slide }: one character of `pat` a sixteenth note.
//   1-9, a-e   a degree of the scale (1 the root; past the scale's length it climbs octaves)
//   q r s t u v w   degrees 1 to 7 an octave down
//   _          hold the note before
//   .          rest
//   x, o       a hit, loud or soft (for drums)
// Tracks loop on their own lengths, so tracks of different lengths drift against each other
// and the quiet songs never quite repeat. `p` is the chance each note plays; `chord` stacks
// more degrees on each note (like [0, 2, 4] for a triad in the scale). `cres: [from, to, v0,
// v1]` swells a track from v0 to v1 times its volume between those steps of its pattern.

const LOW = 'qrstuvw';

/** Parses a pattern into steps: each null (nothing starts) or { deg, len, vel }. */
export function parsePattern(pat) {
  const s = pat.replace(/\s+/g, '');
  const steps = new Array(s.length).fill(null);
  let last = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '_') { if (last) last.len++; continue; }
    last = null;
    if (c === '.') continue;
    let deg = null, vel = 1;
    if (c === 'x') deg = 0;
    else if (c === 'o') { deg = 0; vel = 0.5; }
    else if (c >= '1' && c <= '9') deg = +c;
    else if (c >= 'a' && c <= 'e') deg = 10 + c.charCodeAt(0) - 97;
    else if (LOW.includes(c)) deg = LOW.indexOf(c) + 1 - 7;
    else continue;
    last = steps[i] = { deg, len: 1, vel };
  }
  return steps;
}

/** A degree of a scale as semitones above the root. */
export function degree(scale, deg) {
  const i = deg - 1, n = scale.length;
  const o = Math.floor(i / n);
  return scale[((i % n) + n) % n] + 12 * o;
}

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

export function createMusic(audio, songs) {
  let ctx = null, out = null, verb = null, echoIn = null, noise = null;
  let vol = 0.6, on = true, want = null, timer = 0;
  const playing = []; // { name, song, gain, wet, echo, tracks, step, t, fading }

  function setup() {
    ctx = audio.ctx;
    out = ctx.createGain();
    out.gain.value = on ? vol : 0;
    out.connect(audio.out);
    // a long, dark reverb: noise dying away, a little different in each ear
    const len = Math.floor(ctx.sampleRate * 4.5);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) { lp += (Math.random() * 2 - 1 - lp) * 0.35; d[i] = lp * Math.pow(1 - i / len, 3.2); }
    }
    verb = ctx.createConvolver();
    verb.buffer = ir;
    verb.connect(out);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const nd = noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    timer = setInterval(tick, 40);
  }

  function start(name) {
    const song = songs[name];
    if (!song) return;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(song.gain ?? 0.6, ctx.currentTime + (song.fadeIn ?? 2));
    gain.connect(out);
    // sends: the reverb, and an echo in time with the song
    const wet = ctx.createGain();
    wet.gain.value = song.reverb ?? 0.4;
    gain.connect(wet).connect(verb);
    let echo = null;
    if (song.echo) {
      const d = ctx.createDelay(4), fb = ctx.createGain(), mix = ctx.createGain(), lp = ctx.createBiquadFilter();
      d.delayTime.value = (60 / song.bpm) * song.echo.beats;
      fb.gain.value = song.echo.feedback; mix.gain.value = song.echo.mix;
      lp.type = 'lowpass'; lp.frequency.value = 2200;
      gain.connect(d); d.connect(lp).connect(fb).connect(d); lp.connect(mix).connect(out); mix.connect(wet);
      echo = [d, fb, lp, mix];
    }
    const tracks = song.tracks.map((tr) => {
      const pan = ctx.createStereoPanner();
      pan.pan.value = tr.pan || 0;
      pan.connect(gain);
      return { ...tr, steps: parsePattern(tr.pat), dest: pan };
    });
    playing.push({ name, song, gain, wet, echo, tracks, step: 0, t: ctx.currentTime + 0.1, fading: false });
  }

  function fadeOut(pl, secs = 2) {
    if (pl.fading) return;
    pl.fading = true;
    const g = pl.gain.gain, t = ctx.currentTime;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + secs);
    setTimeout(() => {
      const i = playing.indexOf(pl);
      if (i >= 0) playing.splice(i, 1);
      // let the reverb and echo die away, then take it all apart: the echo's feedback loop would
      // otherwise keep running, unheard, for as long as the page is open
      setTimeout(() => { pl.gain.disconnect(); pl.wet.disconnect(); if (pl.echo) for (const n of pl.echo) n.disconnect(); for (const tr of pl.tracks) tr.dest.disconnect(); }, 6000);
    }, secs * 1000 + 100);
  }

  function tick() {
    if (!ctx || ctx.state !== 'running' || !on) return;
    const ahead = ctx.currentTime + 0.3;
    for (const pl of playing) {
      if (pl.fading) continue;
      const sd = 60 / pl.song.bpm / 4;
      // after a long stall (a hidden tab), start again from now rather than catch up
      if (pl.t < ctx.currentTime - 0.5) pl.t = ctx.currentTime + 0.05;
      while (pl.t < ahead) {
        for (const tr of pl.tracks) {
          const ev = tr.steps[pl.step % tr.steps.length];
          if (!ev || (tr.p != null && Math.random() > tr.p)) continue;
          const swing = pl.song.swing && pl.step % 2 ? pl.song.swing * sd : 0;
          let e = ev;
          if (tr.cres) {
            const [a, b, v0, v1] = tr.cres, i = pl.step % tr.steps.length;
            e = { ...ev, vel: ev.vel * (i <= a ? v0 : i >= b ? v1 : v0 + ((v1 - v0) * (i - a)) / (b - a)) };
          }
          note(pl.song, tr, e, pl.t + swing, ev.len * sd);
        }
        pl.step++;
        pl.t += sd;
      }
    }
  }

  function note(song, tr, ev, t, dur) {
    const f = INST[tr.inst];
    if (!f) return;
    const v = (tr.vol ?? 0.5) * ev.vel;
    if (ev.deg === 0) { f(ctx, tr.dest, t, 0, dur, v, tr, noise); return; }
    for (const c of tr.chord || [0]) {
      const m = song.root + 12 * (tr.oct || 0) + degree(song.scale, ev.deg + c);
      f(ctx, tr.dest, t, mtof(m), dur, v / Math.sqrt((tr.chord || [0]).length), tr, noise);
    }
  }

  return {
    /** The song that should be playing (a key of songs, or null for none). Call it freely:
     *  a change crossfades. Waits for the sound to be allowed to start. */
    want(name) {
      want = name;
      if (!audio.ready) return;
      if (!ctx) setup();
      const cur = playing.find((p) => !p.fading);
      if (cur && cur.name === name) return;
      if (cur) fadeOut(cur);
      if (name) start(name);
    },
    setVolume(v) { vol = v; if (out) out.gain.setTargetAtTime(on ? vol : 0, ctx.currentTime, 0.1); },
    setOn(o) { on = o; if (out) out.gain.setTargetAtTime(on ? vol : 0, ctx.currentTime, 0.2); },
    get playing() { return playing.filter((p) => !p.fading).map((p) => p.name); },
    /** Where song `name` is as it's heard now, in sixteenths from its start (counting on
     *  through its loops), or null when it isn't playing (or the music is off). */
    position(name) {
      const pl = playing.find((p) => p.name === name && !p.fading);
      if (!pl || !on || !ctx || ctx.state !== 'running') return null;
      return pl.step - (pl.t - ctx.currentTime) / (60 / pl.song.bpm / 4);
    },
    get wanted() { return want; },
    stop() { clearInterval(timer); for (const p of [...playing]) fadeOut(p, 0.3); },
  };
}

// ---- the instruments -----------------------------------------------------------------
// Each plays one note: (ctx, dest, start time, frequency, held for, velocity, track, noise).

function env(ctx, t, a, peak, hold, rel) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.setValueAtTime(peak, t + Math.max(a, hold));
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a, hold) + rel);
  return g;
}
function osc(ctx, type, f, t, stop) {
  const o = ctx.createOscillator();
  o.type = type; o.frequency.setValueAtTime(f, t);
  o.start(t); o.stop(stop);
  return o;
}
function noiseSrc(ctx, buf, t, stop) {
  const n = ctx.createBufferSource();
  n.buffer = buf; n.loop = true;
  n.start(t, Math.random() * 0.9); n.stop(stop);
  return n;
}
function filter(ctx, type, f, q = 1) {
  const b = ctx.createBiquadFilter();
  b.type = type; b.frequency.value = f; b.Q.value = q;
  return b;
}
function vibrato(ctx, o, t, stop, rate, depth, delay = 0) {
  const l = osc(ctx, 'sine', rate, t, stop), g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(depth, t + delay + 0.15);
  l.connect(g).connect(o.frequency);
}

/** A plucked string: bright at first, then mellow. bend: starts this much sharp. */
function plucked(ctx, dest, t, f, v, { decay = 0.9, bright = 4, type = 'sawtooth', bend = 0, body = 0 } = {}) {
  const end = t + decay + 0.1;
  const o = osc(ctx, type, f * (1 + bend), t, end);
  if (bend) o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
  const lp = filter(ctx, 'lowpass', f * bright, 1.5);
  lp.frequency.setValueAtTime(Math.min(16000, f * bright * 2.5), t);
  lp.frequency.exponentialRampToValueAtTime(Math.max(200, f * 1.2), t + decay * 0.7);
  const g = env(ctx, t, 0.004, v, 0.004, decay);
  o.connect(lp).connect(g);
  if (body) { const bp = filter(ctx, 'peaking', body, 3); bp.gain.value = 6; g.connect(bp).connect(dest); } else g.connect(dest);
}

/** A breathy wind instrument: a soft tone, its breath, and vibrato on longer notes. */
function blown(ctx, dest, t, f, dur, v, nz, { breath = 0.25, attack = 0.12, scoop = 0, chiff = 0, vib = 0.006 } = {}) {
  const rel = 0.35, end = t + dur + rel + 0.05;
  const o = osc(ctx, 'sine', f * (1 - scoop), t, end);
  if (scoop) o.frequency.exponentialRampToValueAtTime(f, t + 0.25);
  const o2 = osc(ctx, 'triangle', f * 2, t, end);
  const g2 = ctx.createGain(); g2.gain.value = 0.12;
  vibrato(ctx, o, t, end, 5, f * vib, 0.35);
  const g = env(ctx, t, attack, v, dur, rel);
  o.connect(g); o2.connect(g2).connect(g);
  const n = noiseSrc(ctx, nz, t, end), bp = filter(ctx, 'bandpass', f * 2, 2.5), gn = ctx.createGain();
  gn.gain.value = breath;
  n.connect(bp).connect(gn).connect(g);
  if (chiff) {
    const cg = env(ctx, t, 0.005, v * chiff, 0.01, 0.08), hp = filter(ctx, 'highpass', 2500);
    noiseSrc(ctx, nz, t, t + 0.15).connect(hp).connect(cg).connect(dest);
  }
  g.connect(dest);
}

/** Inharmonic partials ringing on: bells, glass, singing bowls. */
function struck(ctx, dest, t, f, v, partials, decay) {
  for (const [r, a, d] of partials) {
    const o = osc(ctx, 'sine', f * r, t, t + decay * d + 0.1);
    const g = env(ctx, t, 0.003, v * a, 0.003, decay * d);
    o.connect(g).connect(dest);
  }
}

export const INST = {
  // a goat: a buzzy voice through the mouth's formants, wobbling, the "maa" opening up
  bleat(ctx, dest, t, f, dur, v) {
    const end = t + dur + 0.15;
    const o = osc(ctx, 'sawtooth', f * 1.05, t, end);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.06);
    // the wobble: fast and deep, like a bleat, more the longer the note
    const l = osc(ctx, 'sine', 9, t, end), lg = ctx.createGain();
    lg.gain.setValueAtTime(f * 0.01, t);
    lg.gain.linearRampToValueAtTime(f * (dur > 0.25 ? 0.045 : 0.02), t + Math.min(dur, 0.4));
    l.connect(lg).connect(o.frequency);
    const g = env(ctx, t, 0.02, v, dur, 0.1);
    for (const [ff, q, a] of [[650, 6, 1], [1150, 7, 0.6], [2500, 8, 0.25]]) {
      const bp = filter(ctx, 'bandpass', ff * 0.6, q), ga = ctx.createGain();
      bp.frequency.setValueAtTime(ff * 0.6, t);
      bp.frequency.linearRampToValueAtTime(ff, t + 0.08); // m... aa
      ga.gain.value = a * 2.2;
      o.connect(bp).connect(ga).connect(g);
    }
    g.connect(dest);
  },
  bass(ctx, dest, t, f, dur, v) {
    const end = t + dur + 0.2;
    const o = osc(ctx, 'triangle', f, t, end), o2 = osc(ctx, 'sine', f / 2, t, end);
    const g = env(ctx, t, 0.01, v, Math.min(dur, 0.12), 0.18);
    o.connect(g); o2.connect(g); g.connect(dest);
  },
  pluck(ctx, dest, t, f, dur, v) { plucked(ctx, dest, t, f, v, { decay: 0.35, bright: 3, type: 'triangle' }); },
  koto(ctx, dest, t, f, dur, v) { plucked(ctx, dest, t, f, v, { decay: 1.6, bright: 5, bend: 0.012, body: 700 }); },
  zheng(ctx, dest, t, f, dur, v, tr) { plucked(ctx, dest, t, f, v, { decay: 1.4, bright: 4, bend: tr.slide ? -0.06 : 0.008, body: 900 }); },
  oud(ctx, dest, t, f, dur, v) { plucked(ctx, dest, t, f, v, { decay: 0.9, bright: 3, bend: 0.02, body: 420 }); },
  charango(ctx, dest, t, f, dur, v) {
    // a quick strum: the same note in two courses, a hair apart
    plucked(ctx, dest, t, f, v * 0.7, { decay: 0.7, bright: 6, type: 'square' });
    plucked(ctx, dest, t + 0.018, f * 2.003, v * 0.4, { decay: 0.6, bright: 6, type: 'square' });
  },
  flute(ctx, dest, t, f, dur, v, tr, nz) { blown(ctx, dest, t, f, dur, v, nz, { breath: 0.2 }); },
  pan(ctx, dest, t, f, dur, v, tr, nz) { blown(ctx, dest, t, f, dur, v, nz, { breath: 0.45, attack: 0.04, chiff: 0.5 }); },
  shaku(ctx, dest, t, f, dur, v, tr, nz) { blown(ctx, dest, t, f, dur, v, nz, { breath: 0.6, attack: 0.2, scoop: 0.05, vib: 0.01 }); },
  // the alphorn, and the Tibetan long horn when it's low enough
  horn(ctx, dest, t, f, dur, v) {
    const end = t + dur + 0.8;
    const o = osc(ctx, 'sawtooth', f, t, end), lp = filter(ctx, 'lowpass', f * 2.5, 0.7);
    lp.frequency.setValueAtTime(f, t); lp.frequency.linearRampToValueAtTime(f * 3, t + 0.4);
    const g = env(ctx, t, 0.3, v, dur, 0.7);
    vibrato(ctx, o, t, end, 4, f * 0.004, 0.5);
    o.connect(lp).connect(g).connect(dest);
  },
  pad(ctx, dest, t, f, dur, v) {
    const rel = 2.5, end = t + dur + rel;
    const g = env(ctx, t, Math.min(1.8, dur * 0.6), v, dur, rel), lp = filter(ctx, 'lowpass', 900, 0.5);
    for (const d of [-7, 6]) { const o = osc(ctx, 'sawtooth', f, t, end); o.detune.value = d; o.connect(lp); }
    lp.connect(g).connect(dest);
  },
  drone(ctx, dest, t, f, dur, v) {
    const rel = 3, end = t + dur + rel;
    const g = env(ctx, t, 2.5, v, dur, rel), lp = filter(ctx, 'lowpass', f * 4, 0.6);
    const o = osc(ctx, 'sawtooth', f, t, end), o2 = osc(ctx, 'sine', f * 1.5, t, end);
    const l = osc(ctx, 'sine', 0.07, t, end), lg = ctx.createGain(); lg.gain.value = f * 1.5; l.connect(lg).connect(lp.frequency);
    o.connect(lp); o2.connect(lp); lp.connect(g).connect(dest);
  },
  bell(ctx, dest, t, f, dur, v) { struck(ctx, dest, t, f, v, [[1, 1, 1], [2.76, 0.35, 0.5], [5.4, 0.15, 0.25]], 2.4); },
  glass(ctx, dest, t, f, dur, v) { struck(ctx, dest, t, f * 2, v, [[1, 1, 1], [2.32, 0.4, 0.7], [4.25, 0.2, 0.4]], 3.5); },
  bowl(ctx, dest, t, f, dur, v) { struck(ctx, dest, t, f, v, [[1, 1, 1], [1.004, 0.8, 1], [2.71, 0.45, 0.6], [2.716, 0.35, 0.6], [5.15, 0.15, 0.3]], 7); },
  // a whale's song under the ice: a slow glide up to the note
  whale(ctx, dest, t, f, dur, v) {
    const end = t + dur + 1;
    const o = osc(ctx, 'sine', f * 0.75, t, end);
    o.frequency.exponentialRampToValueAtTime(f, t + dur * 0.6);
    o.frequency.exponentialRampToValueAtTime(f * 0.9, t + dur + 0.8);
    vibrato(ctx, o, t, end, 3, f * 0.01, 0.3);
    const g = env(ctx, t, dur * 0.3, v, dur, 0.9);
    o.connect(g).connect(dest);
  },
  // drums and things: f is unused (the pattern's x and o)
  drum(ctx, dest, t, f, dur, v, tr, nz) {
    const o = osc(ctx, 'sine', 140, t, t + 0.6);
    o.frequency.exponentialRampToValueAtTime(55, t + 0.25);
    const g = env(ctx, t, 0.003, v, 0.01, 0.45);
    o.connect(g).connect(dest);
    const gn = env(ctx, t, 0.002, v * 0.3, 0.005, 0.06), lp = filter(ctx, 'lowpass', 900);
    noiseSrc(ctx, nz, t, t + 0.12).connect(lp).connect(gn).connect(dest);
  },
  frame(ctx, dest, t, f, dur, v, tr, nz) {
    // a frame drum: doum when loud, a ringing tek when soft
    if (v >= (tr.vol ?? 0.5) * 0.9) { INST.drum(ctx, dest, t, f, dur, v * 0.8, tr, nz); return; }
    const g = env(ctx, t, 0.002, v, 0.005, 0.12), bp = filter(ctx, 'bandpass', 2200, 1.5);
    noiseSrc(ctx, nz, t, t + 0.2).connect(bp).connect(g).connect(dest);
  },
  // high, tuned drums (toms and timbales): a thump that drops to its note, and a stick's click
  tom(ctx, dest, t, f, dur, v, tr, nz) {
    const o = osc(ctx, 'sine', f * 1.6, t, t + 0.5);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
    const o2 = osc(ctx, 'triangle', f * 1.5, t, t + 0.2), g2 = env(ctx, t, 0.002, v * 0.3, 0.003, 0.08);
    const g = env(ctx, t, 0.002, v, 0.01, 0.32);
    o.connect(g).connect(dest); o2.connect(g2).connect(dest);
    const gn = env(ctx, t, 0.001, v * 0.35, 0.003, 0.03), bp = filter(ctx, 'bandpass', Math.min(9000, f * 5), 1.2);
    noiseSrc(ctx, nz, t, t + 0.06).connect(bp).connect(gn).connect(dest);
  },
  snare(ctx, dest, t, f, dur, v, tr, nz) {
    const g = env(ctx, t, 0.001, v, 0.006, 0.14), bp = filter(ctx, 'bandpass', 3200, 0.8);
    noiseSrc(ctx, nz, t, t + 0.2).connect(bp).connect(g).connect(dest);
    const o = osc(ctx, 'triangle', 240, t, t + 0.1), go = env(ctx, t, 0.001, v * 0.4, 0.004, 0.06);
    o.frequency.exponentialRampToValueAtTime(170, t + 0.06);
    o.connect(go).connect(dest);
  },
  // a cymbal rushing up to the downbeat, over the whole note
  swell(ctx, dest, t, f, dur, v, tr, nz) {
    const g = ctx.createGain(), hp = filter(ctx, 'highpass', 3000, 0.7);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.03);
    hp.frequency.setValueAtTime(1500, t); hp.frequency.exponentialRampToValueAtTime(7000, t + dur);
    noiseSrc(ctx, nz, t, t + dur + 0.05).connect(hp).connect(g).connect(dest);
  },
  crash(ctx, dest, t, f, dur, v, tr, nz) {
    const g = env(ctx, t, 0.002, v, 0.02, 1.8), hp = filter(ctx, 'highpass', 4500, 0.6);
    noiseSrc(ctx, nz, t, t + 2).connect(hp).connect(g).connect(dest);
  },
  // a brass stab: bright saws opening and closing fast
  brass(ctx, dest, t, f, dur, v) {
    const end = t + dur + 0.4;
    const lp = filter(ctx, 'lowpass', f * 2, 1.2);
    lp.frequency.setValueAtTime(f * 1.2, t); lp.frequency.exponentialRampToValueAtTime(f * 7, t + 0.06); lp.frequency.exponentialRampToValueAtTime(f * 2.5, t + 0.4);
    for (const d of [-8, 8]) { const o = osc(ctx, 'sawtooth', f, t, end); o.detune.value = d; o.connect(lp); }
    const g = env(ctx, t, 0.02, v, dur, 0.35);
    lp.connect(g).connect(dest);
  },
  block(ctx, dest, t, f, dur, v) {
    const o = osc(ctx, 'sine', v > 0.3 ? 1100 : 820, t, t + 0.1);
    const g = env(ctx, t, 0.001, v, 0.002, 0.05);
    o.connect(g).connect(dest);
  },
  tick(ctx, dest, t, f, dur, v, tr, nz) {
    const g = env(ctx, t, 0.001, v, 0.004, 0.04), hp = filter(ctx, 'highpass', 6500);
    noiseSrc(ctx, nz, t, t + 0.08).connect(hp).connect(g).connect(dest);
  },
  cowbell(ctx, dest, t, f, dur, v) {
    const g = env(ctx, t, 0.002, v, 0.01, 0.5), bp = filter(ctx, 'bandpass', 800, 2.5);
    for (const fr of [562, 845]) osc(ctx, 'square', fr, t, t + 0.6).connect(bp);
    bp.connect(g).connect(dest);
  },
  ting(ctx, dest, t, f, dur, v) { struck(ctx, dest, t, 2350, v, [[1, 1, 1], [1.007, 0.9, 1], [2.9, 0.3, 0.4]], 3); },
};
