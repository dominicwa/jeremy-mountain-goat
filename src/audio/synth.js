// Every sound is synthesised: Jeremy's bleats, hooves, thuds, crunches and splats, wind,
// the wind swirls and little chimes. Nothing is loaded. The context starts on the first key,
// click or button press (browsers won't make sound before one).

export function createAudio() {
  let ctx = null, master = null, noiseBuf = null;
  let wind = null, falls = null, skid = null, jet = null, rotor = null;
  let muted = false;
  let lastBleat = 0;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.7;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp).connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    wind = loop('bandpass', 600, 0.8);
    falls = loop('lowpass', 700, 0.5);
    skid = loop('bandpass', 2400, 2);
    jet = loop('bandpass', 900, 0.7);
    // the helicopter: low noise chopped by its blades
    rotor = loop('lowpass', 420, 0.9);
    const chop = ctx.createGain(); chop.gain.value = 0.5;
    rotor.filt.disconnect(); rotor.filt.connect(chop).connect(rotor.gain);
    const lfo = ctx.createOscillator(), depth = ctx.createGain();
    lfo.type = 'square'; lfo.frequency.value = 13; depth.gain.value = 0.5;
    lfo.connect(depth).connect(chop.gain); lfo.start();
  }

  function loop(type, freq, q) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf; src.loop = true;
    const filt = ctx.createBiquadFilter();
    filt.type = type; filt.frequency.value = freq; filt.Q.value = q;
    const gain = ctx.createGain(); gain.gain.value = 0;
    src.connect(filt).connect(gain).connect(master);
    src.start();
    return { filt, gain };
  }

  const now = () => ctx.currentTime;
  function env(g, t, a, peak, dur, end = 0.0001) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(end, t + dur);
  }
  function noise(t, dur, type, freq, q, peak, a = 0.002, sweepTo = 0) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = ctx.createBiquadFilter();
    f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    const g = ctx.createGain();
    env(g, t, a, peak, dur);
    src.connect(f).connect(g).connect(master);
    src.start(t, Math.random() * 1.5, dur + 0.05);
  }
  function tone(t, dur, type, f0, f1, peak, a = 0.005) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ctx.createGain();
    env(g, t, a, peak, dur);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  /**
   * A goat's bleat: a buzzy voice through "eh" formants, with the fast wobble that makes it
   * a bleat. pitch: base Hz; dur: seconds; shape: 'up' | 'down' | 'flat' | 'scream'.
   */
  function bleat(pitch = 330, dur = 0.5, vol = 0.5, shape = 'flat', wobble = 16) {
    const t = now() + 0.01;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    const f = o.frequency;
    f.setValueAtTime(pitch * 0.8, t);
    f.exponentialRampToValueAtTime(pitch, t + 0.05);
    if (shape === 'up') f.exponentialRampToValueAtTime(pitch * 1.25, t + dur);
    else if (shape === 'down') f.exponentialRampToValueAtTime(pitch * 0.7, t + dur);
    else if (shape === 'scream') { f.exponentialRampToValueAtTime(pitch * 1.5, t + dur * 0.25); f.exponentialRampToValueAtTime(pitch * 0.55, t + dur); }
    else if (shape === 'rise') { f.exponentialRampToValueAtTime(pitch * 1.15, t + dur * 0.6); f.exponentialRampToValueAtTime(pitch * 1.7, t + dur * 0.97); }
    else f.exponentialRampToValueAtTime(pitch * 0.92, t + dur);
    // vibrato and the bleat's tremolo
    const lfo = ctx.createOscillator(); lfo.frequency.value = wobble * (0.9 + Math.random() * 0.2);
    const lg = ctx.createGain(); lg.gain.value = pitch * 0.04;
    lfo.connect(lg).connect(f);
    const trem = ctx.createGain(); trem.gain.value = 0.6;
    const tl = ctx.createGain(); tl.gain.value = 0.4;
    lfo.connect(tl).connect(trem.gain);
    const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 650 + Math.random() * 120; f1.Q.value = 5;
    const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1750 + Math.random() * 200; f2.Q.value = 7;
    const f3 = ctx.createBiquadFilter(); f3.type = 'lowpass'; f3.frequency.value = 3200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    if (shape === 'rise') { g.gain.exponentialRampToValueAtTime(vol * 0.3, t + 0.05); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.9); }
    else { g.gain.exponentialRampToValueAtTime(vol, t + 0.04); g.gain.setValueAtTime(vol, t + dur * 0.7); }
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const mix = ctx.createGain(); mix.gain.value = 1;
    o.connect(trem);
    trem.connect(f1).connect(mix);
    trem.connect(f2).connect(mix);
    trem.connect(f3);
    const thin = ctx.createGain(); thin.gain.value = 0.15; f3.connect(thin).connect(mix);
    mix.connect(g).connect(master);
    o.start(t); lfo.start(t);
    o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
  }

  const S = {
    init,
    get ready() { return !!ctx; },
    setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.7; },
    get muted() { return muted; },
    /** For the music (src/audio/music.js): the context and where sound goes. */
    get ctx() { return ctx; },
    get out() { return master; },

    bleat(kind) {
      if (!ctx) return;
      const t = now();
      if (t - lastBleat < 0.25 && kind !== 'death' && kind !== 'scream') return;
      lastBleat = t;
      const r = Math.random();
      switch (kind) {
        case 'hop': bleat(380 + r * 60, 0.22, 0.28, 'up', 20); break;
        case 'yay': bleat(420 + r * 60, 0.55, 0.4, 'up', 18); break;
        case 'call': bleat(300 + r * 50, 0.7, 0.32, 'flat', 15); break;
        case 'uhoh': bleat(330 + r * 40, 0.45, 0.4, 'down', 22); break;
        case 'oof': bleat(220 + r * 30, 0.18, 0.4, 'down', 26); noise(t, 0.12, 'lowpass', 500, 1, 0.3); break;
        case 'scream': bleat(480 + r * 60, 1.4, 0.5, 'scream', 24); break;
        case 'death': bleat(260 + r * 30, 1.6, 0.45, 'down', 9); break;
        case 'grunt': bleat(170 + r * 30, 0.13, 0.32, 'flat', 30); break;
        // the opening: a lamb's little bleats and cries, his Mum's cry, and a cow
        case 'lamb': bleat(620 + r * 80, 0.3, 0.26, 'up', 22); break;
        case 'help': bleat(640 + r * 40, 0.8, 0.36, 'scream', 24); break;
        case 'mum': bleat(270 + r * 20, 1.1, 0.4, 'scream', 13); break;
        case 'moo': bleat(105 + r * 15, 1.3, 0.38, 'down', 3); break;
      }
    },

    hoof(strength = 0.5, snowy = false) {
      if (!ctx) return;
      const t = now();
      const v = 0.05 + 0.12 * Math.min(1.5, strength);
      if (snowy) noise(t, 0.07, 'lowpass', 900, 1, v * 1.2);
      else {
        noise(t, 0.035, 'bandpass', 2600 + Math.random() * 1500, 4, v);
        tone(t, 0.04, 'triangle', 900 + Math.random() * 300, 500, v * 0.35);
      }
    },

    thud(impact) {
      if (!ctx) return;
      const t = now();
      const k = Math.min(1.5, impact / 600);
      tone(t, 0.25 + 0.2 * k, 'sine', 120, 38, 0.25 + 0.4 * k);
      noise(t, 0.2 + 0.2 * k, 'lowpass', 400 + 600 * k, 1, 0.15 + 0.35 * k);
      if (impact > 300) noise(t + 0.02, 0.25, 'bandpass', 1800, 2, 0.08 * k); // gravel
    },

    rattle(impact) {
      if (!ctx) return;
      const t = now();
      const n = 2 + Math.floor(Math.min(5, impact / 200));
      for (let i = 0; i < n; i++) noise(t + i * 0.025 + Math.random() * 0.02, 0.04, 'bandpass', 1500 + Math.random() * 2500, 5, 0.06 + Math.min(0.2, impact / 3000));
      tone(t, 0.15, 'sine', 90, 45, Math.min(0.5, impact / 1500));
    },

    crunch(impact) { // bones
      if (!ctx) return;
      const t = now();
      const k = Math.min(1.5, impact / 900);
      for (let i = 0; i < 4 + k * 4; i++) noise(t + i * 0.018 + Math.random() * 0.012, 0.03, 'highpass', 2500 + Math.random() * 2500, 2, 0.12 + 0.12 * k);
      tone(t, 0.05, 'square', 300, 90, 0.1 * k);
    },

    splat(impact) {
      if (!ctx) return;
      const t = now();
      const k = Math.min(1.5, impact / 900);
      noise(t, 0.35, 'lowpass', 1400, 1.5, 0.35 + 0.3 * k, 0.002, 200);
      noise(t + 0.03, 0.2, 'bandpass', 700, 3, 0.25 * k, 0.002, 250);
      tone(t, 0.4, 'sine', 90, 30, 0.5 * k);
    },

    munch() { // a mouthful of grass
      if (!ctx) return;
      const t = now();
      for (let i = 0; i < 3; i++) noise(t + i * 0.09, 0.05, 'bandpass', 1800 + Math.random() * 900, 2, 0.06);
    },
    // the power-ups
    flap() { // a parachute opening
      if (!ctx) return;
      const t = now();
      noise(t, 0.25, 'lowpass', 900, 1, 0.25, 0.01, 300);
      tone(t, 0.2, 'sine', 140, 70, 0.2);
    },
    fart() {
      if (!ctx) return;
      const t = now();
      const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 500;
      o.frequency.setValueAtTime(95, t);
      for (let i = 1; i < 12; i++) o.frequency.setValueAtTime(70 + Math.random() * 60, t + i * 0.045);
      env(g, t, 0.01, 0.45, 0.6);
      o.connect(f).connect(g).connect(master); o.start(t); o.stop(t + 0.65);
      noise(t, 0.6, 'lowpass', 400, 1, 0.25, 0.01);
    },
    rocket(on) { // the rainbow rocket's roar, on or off
      if (!ctx) return;
      jet.gain.gain.setTargetAtTime(on ? 0.22 : 0, now(), on ? 0.05 : 0.2);
      if (on) [880, 1175, 1568].forEach((f, i) => tone(now() + i * 0.06, 0.25, 'triangle', f, f * 1.5, 0.06));
    },
    heli(k) { // the rescue helicopter's blades, 0 (gone) to 1 (right overhead)
      if (!ctx) return;
      rotor.gain.gain.setTargetAtTime(Math.min(0.5, k * 0.5), now(), 0.15);
    },
    clank(k = 0.6) { // ladder rungs
      if (!ctx) return;
      const t = now();
      tone(t, 0.12, 'square', 520 + Math.random() * 80, 480, 0.06 * k);
      tone(t, 0.2, 'triangle', 1300, 1250, 0.05 * k);
    },
    shaver() {
      if (!ctx) return;
      const t = now();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(110, t); o.frequency.linearRampToValueAtTime(130, t + 1.2);
      env(g, t, 0.03, 0.14, 1.3);
      o.connect(g).connect(master); o.start(t); o.stop(t + 1.35);
      noise(t, 1.2, 'highpass', 3000, 1, 0.05, 0.03);
    },
    bajo() { // a tune on the bajo sexto: strummed chords and a walking bass
      if (!ctx) return;
      const t = now();
      const C = [131, 165, 196, 262], G = [123, 147, 196, 247], F = [131, 175, 220, 262];
      const bars = [C, C, G, G, C, F, G, C];
      bars.forEach((ch, b) => {
        const t0 = t + b * 0.6;
        tone(t0, 0.5, 'triangle', ch[0] / 2, ch[0] / 2, 0.22);
        tone(t0 + 0.3, 0.3, 'triangle', ch[2] / 2, ch[2] / 2, 0.16);
        for (const off of [0.15, 0.45]) ch.forEach((f, i) => { tone(t0 + off + i * 0.012, 0.35, 'sawtooth', f, f, 0.03); tone(t0 + off + i * 0.012, 0.35, 'triangle', f * 2, f * 2, 0.04); });
      });
    },
    roar(cat = false) { // a bear's roar, or a big cat's hiss
      if (!ctx) return;
      const t = now();
      if (cat) { noise(t, 0.7, 'highpass', 2500, 0.7, 0.25, 0.02); return; }
      const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 700;
      o.frequency.setValueAtTime(90, t); o.frequency.linearRampToValueAtTime(130, t + 0.3); o.frequency.linearRampToValueAtTime(70, t + 1.1);
      env(g, t, 0.08, 0.4, 1.2);
      o.connect(f).connect(g).connect(master); o.start(t); o.stop(t + 1.25);
      noise(t, 1.1, 'bandpass', 400, 1.5, 0.25, 0.08);
    },
    screech() { // a bird of prey
      if (!ctx) return;
      const t = now();
      tone(t, 0.5, 'sawtooth', 2600, 1500, 0.12);
      tone(t + 0.04, 0.45, 'square', 3100, 1800, 0.05);
      noise(t, 0.4, 'bandpass', 3400, 4, 0.08);
    },
    pop() { // an eye, say
      if (!ctx) return;
      const t = now();
      tone(t, 0.08, 'sine', 900, 250, 0.25);
      noise(t, 0.05, 'bandpass', 3000, 3, 0.08);
    },

    splash(impact) {
      if (!ctx) return;
      const t = now();
      const k = Math.min(1.5, impact / 600);
      noise(t, 0.5 + 0.4 * k, 'bandpass', 1800, 0.8, 0.2 + 0.3 * k, 0.005, 500);
      for (let i = 0; i < 5; i++) tone(t + 0.05 + Math.random() * 0.4, 0.06, 'sine', 600 + Math.random() * 900, 1500, 0.05);
    },

    paddle() { if (ctx) noise(now(), 0.12, 'bandpass', 1100, 1.5, 0.05); },

    beat(good, level) {
      if (!ctx) return;
      const t = now();
      if (good) { tone(t, 0.09, 'triangle', 700 + level * 700, 900 + level * 900, 0.15); tone(t, 0.06, 'sine', 1400 + level * 1400, 1400 + level * 1400, 0.06); }
      else tone(t, 0.12, 'square', 160, 110, 0.08);
    },

    whoosh(k = 1) { if (ctx) noise(now(), 0.35, 'bandpass', 500, 1, 0.12 * k, 0.05, 1400); },

    chime() {
      if (!ctx) return;
      const t = now();
      [784, 1047, 1319].forEach((f, i) => tone(t + i * 0.09, 0.5, 'triangle', f, f, 0.12));
    },

    /** Ta-da-daaa! in poops: a Poopy Loopy. */
    poopJingle() {
      if (!ctx) return;
      const t = now();
      [[0, 196, 0.12], [0.15, 196, 0.12], [0.3, 262, 0.7]].forEach(([at, f, dur]) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
        o.type = 'sawtooth'; lp.type = 'lowpass'; lp.frequency.value = 700; lp.Q.value = 4;
        o.frequency.setValueAtTime(f, t + at);
        // the wet flutter of it
        for (let i = 1; i < dur / 0.035; i++) o.frequency.setValueAtTime(f * (0.9 + Math.random() * 0.2), t + at + i * 0.035);
        env(g, t + at, 0.01, 0.4, dur);
        o.connect(lp).connect(g).connect(master); o.start(t + at); o.stop(t + at + dur + 0.05);
        noise(t + at, dur * 0.8, 'lowpass', 380, 1, 0.18, 0.01);
      });
      [523, 659, 784].forEach((f, i) => tone(t + 0.3 + i * 0.05, 0.8, 'triangle', f, f, 0.09));
    },
    /** A burst of rainbow powder: a soft whump and a fizz. */
    powder() {
      if (!ctx) return;
      const t = now();
      noise(t, 0.9, 'lowpass', 900, 0.8, 0.5, 0.005, 120);
      noise(t + 0.05, 1.2, 'bandpass', 5000, 1.5, 0.12, 0.05, 1800);
      tone(t, 0.5, 'sine', 120, 45, 0.4);
    },
    /** Meeeeehhhh-HHHHH!: a long bleat, rising and getting louder (dur seconds). */
    meh(dur = 2) { if (ctx) { lastBleat = now(); bleat(400 + Math.random() * 40, Math.max(0.6, dur), 0.55, 'rise', 26); } },
    /** The giant bajo's smack: a whoosh, a wooden thwock and all twelve strings ringing. */
    smack() {
      if (!ctx) return;
      const t = now();
      noise(t - 0.01, 0.25, 'bandpass', 900, 0.7, 0.35, 0.15, 3000);
      noise(t + 0.2, 0.12, 'lowpass', 1600, 1, 0.8, 0.001);
      tone(t + 0.2, 0.25, 'sine', 180, 70, 0.6, 0.001);
      [98, 147, 196, 247, 294, 392].forEach((f, i) => { tone(t + 0.2 + i * 0.012, 1.6, 'sawtooth', f, f * 0.995, 0.035, 0.002); tone(t + 0.2 + i * 0.012, 1.6, 'triangle', f * 2, f * 2, 0.03, 0.002); });
    },
    /** Skidding to a halt: a squeal of hooves on rock. */
    skid(dur = 0.7) {
      if (!ctx) return;
      const t = now();
      noise(t, dur, 'bandpass', 2600, 6, 0.35, 0.01, 1700);
      tone(t, dur, 'square', 1500, 1100, 0.04, 0.01);
    },
    /** DUN DUN DUNNN on the bajo: crashed. */
    dunDunDun(delay = 0) {
      if (!ctx) return;
      const t = now() + delay;
      [[0, 147, 0.32], [0.38, 147, 0.32], [0.76, 117, 1.6]].forEach(([at, f, dur]) => {
        for (const m of [1, 2, 1.5]) { tone(t + at, dur, 'sawtooth', f * m, f * m * (dur > 1 ? 0.97 : 1), 0.06 / m, 0.004); tone(t + at, dur, 'triangle', f * m, f * m, 0.08 / m, 0.004); }
      });
    },
    /** A bomb falling: the long whistle down. */
    whistle() { if (ctx) { const t = now(); tone(t, 2.2, 'sine', 2200, 700, 0.07, 0.2); tone(t, 2.2, 'sine', 2215, 705, 0.04, 0.2); } },
    /** A rocket firing: an enormous roar. */
    blastOff() {
      if (!ctx) return;
      const t = now();
      noise(t, 2.2, 'lowpass', 420, 0.7, 0.9, 0.02, 160);
      noise(t, 1.6, 'bandpass', 1400, 0.6, 0.35, 0.01, 500);
      tone(t, 1.8, 'sawtooth', 70, 38, 0.3, 0.02);
      tone(t, 1.2, 'sine', 55, 30, 0.6, 0.01);
    },
    /** Hitting the ground as a bomb: a boom and the rubble. */
    boom() {
      if (!ctx) return;
      const t = now();
      noise(t, 1.8, 'lowpass', 600, 0.8, 1, 0.003, 60);
      tone(t, 1.2, 'sine', 90, 25, 0.9, 0.003);
      noise(t + 0.15, 1.4, 'bandpass', 2400, 1, 0.18, 0.05, 900);
    },
    /** Ready again: a little blip. */
    blip() { if (ctx) { const t = now(); tone(t, 0.08, 'square', 880, 880, 0.06); tone(t + 0.08, 0.12, 'square', 1320, 1320, 0.06); } },
    fanfare() {
      if (!ctx) return;
      const t = now();
      [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(t + i * 0.13, i === 5 ? 0.9 : 0.2, 'triangle', f, f, 0.16));
    },

    /** Every frame: wind with his speed in the air, the roar of the nearest swirl, scraping rock. */
    update(windK, gustK, skidK) {
      if (!ctx) return;
      const t = now();
      wind.gain.gain.setTargetAtTime(Math.min(0.35, windK * 0.3), t, 0.1);
      wind.filt.frequency.setTargetAtTime(300 + windK * 900, t, 0.1);
      falls.gain.gain.setTargetAtTime(Math.min(0.3, gustK * 0.3), t, 0.3);
      skid.gain.gain.setTargetAtTime(Math.min(0.12, skidK * 0.12), t, 0.04);
    },
  };
  return S;
}
