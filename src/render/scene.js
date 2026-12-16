// The world around the rock: sky, distant ranges, clouds, trees, the wind swirls, the level's
// sign and the summit flag; the aim arrow; and the heads-up display.
import { drawIcon } from './icons.js';
import { noise1 } from '../sim/rng.js';
import { UNITS_PER_M } from '../config.js';
import { drawHead } from './art.js';

const TAU = Math.PI * 2;

const PLAIN = { sky: ['#3f86c6', '#a9cbe6', '#dbe9f2'], ranges: ['#b9cde0', '#9fb7cc', '#8aa3b9'], rangeSnow: true };

export function createScene(T, theme = PLAIN) {
  const seed = T.seed;
  const rc = theme.ranges || PLAIN.ranges, sc = theme.sky || PLAIN.sky;
  // distant ranges: [parallax, colour, height scale, base offset, wavelength]
  const ranges = [
    [0.08, rc[0], 1.0, 0.1, 520],
    [0.18, rc[1], 0.8, 0.0, 360],
    [0.32, rc[2], 0.55, -0.12, 240],
  ];
  const clouds = [];
  for (let i = 0; i < 26; i++) clouds.push({ x: noise1(i * 7.3, seed + 50) * 40000, y: 0.15 + noise1(i * 3.1, seed + 51) * 0.5, s: 0.6 + noise1(i * 5.7, seed + 52) * 1.2, p: 0.04 + noise1(i, seed + 53) * 0.08 });

  /** between() draws the chapter's landmark, behind the nearest ranges. */
  function sky(ctx, W, H, view, between) {
    const alt = Math.max(0, Math.min(1, (view.y - T.base) / (T.top - T.base)));
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, sc[0]);
    g.addColorStop(0.65, sc[1]);
    g.addColorStop(1, sc[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const dk = ctx.createLinearGradient(0, 0, 0, H * 0.6); // the sky darkens as he climbs
    dk.addColorStop(0, `rgba(10,30,70,${alt * 0.3})`); dk.addColorStop(1, 'rgba(10,30,70,0)');
    ctx.fillStyle = dk;
    ctx.fillRect(0, 0, W, H);
    // the sun
    ctx.fillStyle = 'rgba(255,250,225,0.9)';
    ctx.beginPath(); ctx.arc(W * 0.78, H * 0.18, Math.min(W, H) * 0.045, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,250,225,0.18)';
    ctx.beginPath(); ctx.arc(W * 0.78, H * 0.18, Math.min(W, H) * 0.09, 0, TAU); ctx.fill();
    const scale = Math.min(W, H);
    // clouds
    for (const c of clouds) {
      const wrapW = W + 600;
      let x = ((c.x - view.x * c.p) % wrapW + wrapW) % wrapW - 300;
      const y = H * c.y + (view.y - T.base) * c.p * 0.05;
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      const s = scale * 0.06 * c.s;
      ctx.beginPath();
      ctx.ellipse(x, y, s * 1.6, s * 0.5, 0, 0, TAU);
      ctx.ellipse(x - s * 0.7, y + s * 0.1, s * 0.8, s * 0.4, 0, 0, TAU);
      ctx.ellipse(x + s * 0.5, y - s * 0.25, s * 0.9, s * 0.55, 0, 0, TAU);
      ctx.fill();
    }
    // distant ranges, with snowy tops on the farthest
    for (let r = 0; r < ranges.length; r++) {
      if (r === 2 && between) between();
      const [p, col, hs, off, wl] = ranges[r];
      const baseY = H * (0.62 + r * 0.08) + (view.y - T.base) * p * 0.12 - off * H;
      const ys = [];
      const step = 8;
      for (let x = 0; x <= W + step; x += step) {
        const wx = (x - W / 2) * (1.2 + r * 0.3) / (W / 1280) + view.x * p;
        const n = noise1(wx / wl, seed + 60 + r) * 0.65 + noise1(wx / (wl * 0.37), seed + 70 + r) * 0.25 + noise1(wx / (wl * 0.1), seed + 80 + r) * 0.1;
        const ridge = 1 - Math.abs(n * 2 - 1); // sharp peaks
        ys.push([x, baseY - ridge * H * 0.32 * hs, wx]);
      }
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (const [x, y] of ys) ctx.lineTo(x, y);
      ctx.lineTo(W, H);
      ctx.fill();
      if (r < 2 && theme.rangeSnow !== false) {
        // snow on the higher peaks: a cap that follows the ridge, with a ragged lower edge
        ctx.fillStyle = r === 0 ? 'rgba(246,250,255,0.85)' : 'rgba(236,243,250,0.7)';
        ctx.beginPath();
        let run = [];
        const cap = () => {
          if (run.length > 1) {
            ctx.moveTo(run[0][0], run[0][1]);
            for (const [x, y] of run) ctx.lineTo(x, y);
            for (let i = run.length - 1; i >= 0; i--) ctx.lineTo(run[i][0], run[i][2]);
            ctx.closePath();
          }
          run = [];
        };
        for (const [x, y, wx] of ys) {
          const line = baseY - H * 0.32 * hs * (0.58 + noise1(wx / 40, seed + 90) * 0.1);
          if (y < line) run.push([x, y, Math.min(line, y + H * hs * (0.025 + 0.05 * noise1(wx / 23, seed + 91)))]);
          else cap();
        }
        cap();
        ctx.fill();
      }
    }
    // haze towards the ground
    const hz = ctx.createLinearGradient(0, H * 0.5, 0, H);
    hz.addColorStop(0, 'rgba(220,232,242,0)'); hz.addColorStop(1, 'rgba(220,232,242,0.55)');
    ctx.fillStyle = hz; ctx.fillRect(0, H * 0.5, W, H * 0.5);
  }

  function trees(ctx, sx, sy, z, view, snowY) {
    const x0 = view.x - view.w * 0.7, x1 = view.x + view.w * 0.7;
    for (const tr of T.trees) {
      if (tr.x < x0 || tr.x > x1) continue;
      const X = sx(tr.x), Y = sy(tr.y - 4);
      const h = tr.h * z, w = h * tr.w;
      ctx.fillStyle = '#4b3a2a';
      ctx.fillRect(X - w * 0.07, Y - h * 0.2, w * 0.14, h * 0.22);
      const dark = tr.kind ? '#2e5a3e' : '#264d36', light = tr.kind ? '#3f7350' : '#356246';
      const snow = tr.y > snowY(tr.x) - 260;
      for (let i = 0; i < 4; i++) {
        const ty = Y - h * (0.15 + i * 0.21), tw = w * (1 - i * 0.2);
        ctx.fillStyle = dark;
        ctx.beginPath(); ctx.moveTo(X + tr.lean * h, ty - h * 0.34); ctx.lineTo(X - tw / 2, ty); ctx.lineTo(X + tw / 2, ty); ctx.closePath(); ctx.fill();
        ctx.fillStyle = light;
        ctx.beginPath(); ctx.moveTo(X + tr.lean * h, ty - h * 0.34); ctx.lineTo(X - tw / 2, ty); ctx.lineTo(X - tw * 0.05, ty); ctx.closePath(); ctx.fill();
        if (snow) { ctx.fillStyle = 'rgba(245,250,255,0.9)'; ctx.beginPath(); ctx.moveTo(X + tr.lean * h, ty - h * 0.34); ctx.lineTo(X - tw * 0.22, ty - h * 0.2); ctx.lineTo(X + tw * 0.22, ty - h * 0.2); ctx.closePath(); ctx.fill(); }
      }
    }
  }

  /** The wind swirls: spiral arms turning, and wisps rising through them, as strong as the wind. */
  function swirls(ctx, sx, sy, z, t, view, love = false) {
    ctx.save();
    ctx.lineCap = 'round';
    for (const g of T.gusts) {
      if (Math.abs(g.x - view.x) > view.w + g.r || Math.abs(g.y - view.y) > view.w + g.h) continue;
      if (love) { hearts(ctx, sx, sy, z, t, g); continue; }
      const k = g.strength / 1800;
      const X = sx(g.x), Y = sy(g.y);
      // a soft glow, stretched as tall as the swirl
      ctx.save();
      ctx.translate(X, Y); ctx.scale(1, g.h / g.r);
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, g.r * z);
      glow.addColorStop(0, `rgba(235,245,255,${0.16 * k})`); glow.addColorStop(1, 'rgba(235,245,255,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, g.r * z, 0, TAU); ctx.fill();
      // spiral arms, turning, brightest near the heart
      const turn = t * g.spin * 1.8 * k;
      ctx.lineWidth = Math.max(1.5, (2 + 3 * k) * z * 0.7);
      for (let arm = 0; arm < 3; arm++) {
        let px = 0, py = 0;
        for (let i = 0; i <= 24; i++) {
          const u = i / 24;
          const a = turn + (arm * TAU) / 3 + u * 3.2 * g.spin;
          const r = g.r * z * (0.08 + 0.7 * u);
          const x = Math.cos(a) * r, y = Math.sin(a) * r;
          if (i > 0) {
            ctx.strokeStyle = `rgba(240,250,255,${0.45 * k * Math.sin(Math.PI * Math.min(1, u * 1.3))})`;
            ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
          }
          px = x; py = y;
        }
      }
      ctx.restore();
      // wisps rising along the wind, faster and thicker where it's stronger
      const n = Math.round(10 + 10 * k);
      const ax = g.dx, ay = g.dy, lx = -ay, ly = ax;
      for (let i = 0; i < n; i++) {
        const seed = i * 2.399;
        const u = (t * (0.35 + 0.45 * k) + i / n) % 1; // along: 0 bottom, 1 top
        const along = (u * 2 - 1) * g.h;
        const side = Math.sin(seed * 3.1) * g.r * 0.85 * Math.sqrt(Math.max(0, 1 - (along / g.h) ** 2));
        const wob = Math.sin(t * 3 + seed) * g.r * 0.08;
        const wx = g.x + ax * along + lx * (side + wob), wy = g.y + ay * along + ly * (side + wob);
        const q = (side / g.r) ** 2 + (along / g.h) ** 2;
        const a = Math.max(0, (1 - q) * (1 - q)) * Math.sin(Math.PI * u);
        if (a < 0.02) continue;
        const len = (30 + 50 * k) * a;
        const curl = g.spin * 0.6;
        ctx.strokeStyle = `rgba(255,255,255,${0.75 * a * Math.min(1, k)})`;
        ctx.lineWidth = Math.max(1, (1.5 + 2 * k) * z);
        ctx.beginPath();
        ctx.moveTo(sx(wx), sy(wy));
        ctx.quadraticCurveTo(sx(wx - ax * len * 0.5 + lx * len * curl * 0.3), sy(wy - ay * len * 0.5 + ly * len * curl * 0.3), sx(wx - ax * len + lx * len * curl * 0.1), sy(wy - ay * len + ly * len * curl * 0.1));
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function markers(ctx, sx, sy, z, t) {
    const s = T.start;
    signpost(ctx, sx(s.platform.x0 + 90), sy(s.platform.y), z, `LEVEL ${T.level.level}`);
    // the flag on the last summit
    const fx = T.flagX, fy = T.finish.y;
    ctx.strokeStyle = '#3b3227'; ctx.lineWidth = 3 * z;
    ctx.beginPath(); ctx.moveTo(sx(fx), sy(fy)); ctx.lineTo(sx(fx), sy(fy + 180)); ctx.stroke();
    ctx.fillStyle = '#d23b2e';
    ctx.beginPath(); ctx.moveTo(sx(fx), sy(fy + 180));
    for (let i = 0; i <= 8; i++) ctx.lineTo(sx(fx + i * 9), sy(fy + 180 - 2 + Math.sin(t * 5 + i * 0.7) * 4));
    for (let i = 8; i >= 0; i--) ctx.lineTo(sx(fx + i * 9), sy(fy + 135 + Math.sin(t * 5 + i * 0.7) * 4));
    ctx.closePath(); ctx.fill();
  }

  function signpost(ctx, X, Y, z, text) {
    ctx.fillStyle = '#5b4632'; ctx.fillRect(X - 2 * z, Y - 50 * z, 4 * z, 50 * z);
    ctx.fillStyle = '#8a6a44'; ctx.fillRect(X - 32 * z, Y - 62 * z, 64 * z, 18 * z);
    ctx.fillStyle = '#fff'; ctx.font = `700 ${Math.max(6, 11 * z)}px system-ui, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(text, X, Y - 49 * z);
  }

  /** The aim arrow from his chest, and how much he's charged. */
  function aim(ctx, sx, sy, z, g, t) {
    if (g.state !== 'stand' || g.stranded || g.dead) return;
    const a = g.aim, c = g.charging ? g.charge : 0;
    const ox = g.cx + Math.cos(a) * 26, oy = g.cy + Math.sin(a) * 26;
    const len = 50 + 90 * c;
    const ex = ox + Math.cos(a) * len, ey = oy + Math.sin(a) * len;
    const X0 = sx(ox), Y0 = sy(oy), X1 = sx(ex), Y1 = sy(ey);
    const pulse = g.charging ? 1 : 0.75 + 0.25 * Math.sin(t * 5);
    const col = `hsl(${110 - 110 * c}, 85%, ${58 + 8 * pulse}%)`;
    const ang = Math.atan2(Y1 - Y0, X1 - X0);
    const w = Math.max(3, 5 * z);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(20,30,40,0.55)'; ctx.lineWidth = w + 4;
    ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X1, Y1); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X1, Y1); ctx.stroke();
    ctx.translate(X1, Y1); ctx.rotate(ang);
    const hs = Math.max(9, 14 * z);
    ctx.fillStyle = col; ctx.strokeStyle = 'rgba(20,30,40,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(hs, 0); ctx.lineTo(-hs * 0.4, -hs * 0.7); ctx.lineTo(-hs * 0.4, hs * 0.7); ctx.closePath(); ctx.stroke(); ctx.fill();
    ctx.restore();
  }

  /** Teetering or hanging on: a meter of how close he is to going over, and a prompt to tap. */
  function brink(ctx, sx, sy, z, g, t, C, key) {
    let k;
    if (g.state === 'wobble' && g.lean > C.tipPoint * 0.7) k = g.lean;
    else if (g.state === 'hang') k = 1 - g.haul;
    else return;
    const X = sx(g.cx), Y = sy(g.cy + 55);
    const w = 90, hgt = 10;
    ctx.save();
    ctx.fillStyle = 'rgba(16,28,40,0.6)'; roundRect(ctx, X - w / 2 - 3, Y - 3, w + 6, hgt + 6, 7); ctx.fill();
    ctx.fillStyle = `hsl(${120 - 120 * Math.min(1, k)}, 85%, 55%)`; roundRect(ctx, X - w / 2, Y, w * Math.min(1, k), hgt, 5); ctx.fill();
    if (g.state === 'hang') { ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(X - w / 2 + w * (1 - g.hangT / C.hangTime), Y - 2, 2, hgt + 4); }
    const pulse = 1 + 0.12 * Math.sin(t * 18);
    ctx.font = `900 ${Math.round(20 * pulse)}px system-ui, sans-serif`; ctx.textAlign = 'center';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(16,28,40,0.75)'; ctx.fillStyle = '#ffe27a';
    const msg = `TAP ${key}!`;
    ctx.strokeText(msg, X, Y - 10); ctx.fillText(msg, X, Y - 10);
    ctx.restore();
  }

  // --- the heads-up display ------------------------------------------------------------
  let profilePath = null;
  function minimap(ctx, W, H, g, deathXs, u = 1) {
    const mw = Math.min(W * 0.42, 560 * u), mh = Math.min(50 * u, H * 0.09);
    const x0 = (W - mw) / 2, y0 = 12 * u;
    ctx.fillStyle = 'rgba(16,28,40,0.45)';
    roundRect(ctx, x0 - 8 * u, y0 - 6 * u, mw + 16 * u, mh + 12 * u, 10 * u); ctx.fill();
    const lo = T.base - 200, hi = T.top + 100;
    const X = (x) => x0 + (x / T.L) * mw, Y = (y) => y0 + mh - ((y - lo) / (hi - lo)) * mh;
    if (!profilePath || profilePath.W !== W || profilePath.H !== H) {
      const p = new Path2D();
      p.moveTo(X(0), y0 + mh);
      for (let i = 0; i < T.profile.length; i++) p.lineTo(X(i * 40), Y(T.profile[i]));
      p.lineTo(X(T.L), y0 + mh); p.closePath();
      profilePath = { p, W, H };
    }
    ctx.fillStyle = 'rgba(220,228,236,0.85)';
    ctx.fill(profilePath.p);
    ctx.fillStyle = 'rgba(240,180,60,0.55)';
    const px = X(Math.max(0, Math.min(T.L, g.cx)));
    ctx.save(); ctx.clip(profilePath.p); ctx.fillRect(x0, y0, px - x0, mh); ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (const s of T.gusts) { ctx.beginPath(); ctx.arc(X(s.x), Y(s.y), 2 * u, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#d23b2e'; ctx.fillRect(X(T.flagX) - u, Y(T.finish.y) - 10 * u, 2 * u, 10 * u);
    ctx.fillStyle = '#7a0a10';
    for (const dx of deathXs) { ctx.beginPath(); ctx.arc(X(dx), y0 + mh - 3 * u, 2 * u, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1b2733'; ctx.lineWidth = 2 * u;
    ctx.beginPath(); ctx.arc(px, Y(Math.max(lo, Math.min(hi, g.cy))), 5 * u, 0, TAU); ctx.fill(); ctx.stroke();
  }

  function hud(ctx, W, H, g, info) {
    const u = info.u || 1, s = 15 * u, m = 14 * u; // u: device pixels per HUD unit
    const text = (str, x, y) => { ctx.strokeText(str, x, y); ctx.fillText(str, x, y); };
    ctx.textAlign = 'left'; ctx.lineJoin = 'round';
    ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(16,28,40,0.6)'; ctx.lineWidth = 4 * u;
    ctx.font = `800 ${s * 1.15}px system-ui, sans-serif`;
    let y = m + s * 1.1;
    text(`${info.chapter ? info.chapter + ' · ' : ''}Level ${info.level} of ${info.levels}`, m, y);
    ctx.font = `700 ${s * 1.35}px system-ui, sans-serif`;
    y += s * 1.6;
    text(clock(info.time), m, y);
    y += s * 0.6;
    // lives: a little Jeremy for each
    if (info.lives != null) {
      const hs = s * 0.62, n = Math.min(info.lives, 9);
      for (let i = 0; i < Math.max(1, n); i++) drawHead(ctx, m + hs * 1.2 + i * hs * 2.6, y + hs * 2.4, hs, { grey: n === 0 });
      if (info.lives > 9) { ctx.font = `700 ${s * 0.9}px system-ui, sans-serif`; text(`×${info.lives}`, m + 9 * hs * 2.6 + 4 * u, y + hs * 2.6); }
      y += hs * 4;
    }
    ctx.font = `600 ${s * 0.85}px system-ui, sans-serif`;
    if (info.best) { y += s * 0.9; text('Level Best ' + info.best.toLocaleString(), m, y); }
    // the score, top right
    ctx.textAlign = 'right';
    ctx.font = `800 ${s * 1.6}px system-ui, sans-serif`;
    text(info.score.toLocaleString(), W - m, m + s * 1.4);
    ctx.font = `600 ${s * 0.8}px system-ui, sans-serif`;
    if (info.next) text(`Power-Up at ${info.next.toLocaleString()}`, W - m, m + s * 2.6);
    if (info.streak > 1) { ctx.font = `700 ${s * 0.9}px system-ui, sans-serif`; ctx.fillStyle = '#bff08f'; text(`Clean ×${info.streak}`, W - m, m + s * 3.8); ctx.fillStyle = '#fff'; }
    // a bonus going up or just won, top middle, throbbing: the rainbow rocket's flight (in
    // rainbow letters) or a Poopy Loopy
    if (info.banner) {
      const B = info.banner, pulse = 1 + 0.08 * Math.sin((info.t || 0) * 12) + (B.pop || 0) * 0.25;
      const U = info.u || 1, by = 18 * U + Math.min(50 * U, H * 0.09) + s * 1.7; // under the course map
      const jit = B.shudder ? s * 0.25 * Math.max(0.3, B.alpha ?? 1) : 0; // shuddering as he fires off
      ctx.save(); ctx.translate(W / 2 + (Math.random() - 0.5) * jit, by + (Math.random() - 0.5) * jit); ctx.scale(pulse, pulse);
      ctx.textAlign = 'center'; ctx.globalAlpha = B.alpha ?? 1;
      ctx.font = `900 ${s * 1.5}px system-ui, sans-serif`;
      const line = `${B.text} ${B.pts.toLocaleString()}${B.mult > 1 ? ` ×${B.mult}` : ''}`;
      ctx.lineWidth = s * 0.3; ctx.strokeStyle = 'rgba(20,16,30,0.75)'; ctx.strokeText(line, 0, 0);
      if (B.rainbow) {
        const w = ctx.measureText(line).width, gr = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
        const RB = ['#ff4d4d', '#ff9f1c', '#ffe14d', '#5fdd6b', '#4db8ff', '#9b6bff'];
        RB.forEach((c, i) => gr.addColorStop(((i / 5) + (info.t || 0) * 0.4) % 1, c));
        ctx.fillStyle = gr;
      } else ctx.fillStyle = B.col || '#c98a4b';
      ctx.fillText(line, 0, 0);
      ctx.restore();
    }
    // the power-ups held, bottom right: each with its name, the one picked ringed and lifted,
    // and the keys to use it and to switch
    if (info.inv && info.inv.length) {
      const bs = s * 3.4, gap = 8 * u, n = info.inv.length;
      let x = W - m - n * (bs + gap) + gap;
      const y0 = H - m - bs - s * 1.2;
      info.inv.forEach((it, i) => {
        const on = i === info.sel, yy = y0 - (on ? 6 * u : 0);
        ctx.fillStyle = on ? 'rgba(232,181,40,0.95)' : 'rgba(16,28,40,0.55)';
        roundRect(ctx, x, yy, bs, bs, 10 * u); ctx.fill();
        if (on) { ctx.lineWidth = 3 * u; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.strokeStyle = 'rgba(16,28,40,0.6)'; ctx.lineWidth = 4 * u; }
        ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
        drawIcon(ctx, it.id, x + bs / 2, yy + bs * 0.42, bs * 0.62, info.t || 0);
        ctx.font = `700 ${s * 0.62}px system-ui, sans-serif`;
        ctx.fillStyle = on ? '#23303b' : '#fff';
        ctx.fillText(it.short, x + bs / 2, yy + bs * 0.9);
        // recharging: a shade that sweeps away as it comes back
        if (it.cool > 0) {
          ctx.save(); roundRect(ctx, x, yy, bs, bs, 10 * u); ctx.clip();
          ctx.fillStyle = 'rgba(10,18,26,0.6)'; ctx.beginPath(); ctx.moveTo(x + bs / 2, yy + bs / 2);
          ctx.arc(x + bs / 2, yy + bs / 2, bs, -Math.PI / 2, -Math.PI / 2 + it.cool * Math.PI * 2); ctx.closePath(); ctx.fill();
          ctx.restore();
          // and how long until it's back
          ctx.font = `800 ${s * 1.1}px system-ui, sans-serif`; ctx.fillStyle = '#fff';
          ctx.fillText(it.left.toFixed(1), x + bs / 2, yy + bs * 0.55);
        }
        x += bs + gap;
      });
      ctx.textAlign = 'right'; ctx.fillStyle = '#fff';
      ctx.font = `700 ${s * 0.85}px system-ui, sans-serif`;
      text(`${info.useKey}: Use ${info.selName}${n > 1 ? `   ${info.cycleKey}: Switch` : ''}`, W - m, H - m);
    }
    ctx.textAlign = 'left';
    // speed, bottom left
    const speed = g.state === 'air' || g.state === 'tumble' ? Math.hypot(g.vx, g.vy) : Math.abs(g.vs);
    const kmh = Math.round((speed / UNITS_PER_M) * 3.6);
    const bx = m, by = H - m - 4 * u;
    ctx.font = `800 ${s * 1.8}px system-ui, sans-serif`;
    text(kmh, bx, by);
    const kw = ctx.measureText(kmh).width;
    ctx.font = `600 ${s * 0.8}px system-ui, sans-serif`;
    text('km/h', bx + kw + 6 * u, by);
    // legs: open or curled, in the air
    if (g.state === 'air') {
      const gw = Math.min(160 * u, W * 0.2), gx = bx, gy = by - s * 3, gh = 10 * u;
      ctx.fillStyle = 'rgba(16,28,40,0.5)'; roundRect(ctx, gx, gy, gw, gh, gh / 2); ctx.fill();
      const o = g.open;
      ctx.fillStyle = o > 0.5 ? '#9fd8ff' : '#ffd27a'; roundRect(ctx, gx, gy, gw * Math.max(0.04, o), gh, gh / 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = `600 ${s * 0.75}px system-ui, sans-serif`;
      text(o > 0.65 ? 'OPEN' : o < 0.2 ? 'CURLED' : 'LEGS', gx + gw + 8 * u, gy + gh * 0.95);
    }
    // the charge, bottom centre
    if (g.state === 'stand' && g.charging) {
      const gw = Math.min(300 * u, W * 0.4), gx = (W - gw) / 2, gy = H - 40 * u, gh = 10 * u;
      ctx.fillStyle = 'rgba(16,28,40,0.5)'; roundRect(ctx, gx - 4 * u, gy - 4 * u, gw + 8 * u, gh + 8 * u, 8 * u); ctx.fill();
      ctx.fillStyle = `hsl(${110 - 110 * g.charge}, 85%, 58%)`; roundRect(ctx, gx, gy, gw * g.charge, gh, gh / 2); ctx.fill();
    }
    if (g.damage > 0.02) {
      const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.7);
      v.addColorStop(0, 'rgba(120,0,0,0)'); v.addColorStop(1, `rgba(140,0,0,${Math.min(0.6, g.damage * 0.6)})`);
      ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    }
    if (info.survey) {
      ctx.textAlign = 'center'; ctx.font = `700 ${s}px system-ui, sans-serif`; ctx.fillStyle = '#fff';
      text('LOOKING AHEAD', W / 2, H - 60 * u);
    }
  }

  /** A heart wind (Mum's photo): a pink glow and hearts streaming up, from the canyon's floor up. */
  function hearts(ctx, sx, sy, z, t, g) {
    const r = g.r * 1.2, top = g.y + g.h * 1.2, bot = Math.min(g.y - g.h, T.canyons.length ? Math.min(...T.canyons.map((c) => c.floor)) : g.y - g.h * 2) - 200;
    const X = sx(g.x);
    const glow = ctx.createLinearGradient(0, sy(top), 0, sy(bot));
    glow.addColorStop(0, 'rgba(255,120,170,0)'); glow.addColorStop(0.35, 'rgba(255,120,170,0.18)'); glow.addColorStop(1, 'rgba(255,120,170,0.08)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.ellipse(X, sy(g.y), r * z, g.h * 1.2 * z, 0, Math.PI, TAU); ctx.lineTo(X + r * z, sy(bot)); ctx.lineTo(X - r * z, sy(bot)); ctx.closePath(); ctx.fill();
    const n = 40, span = top - bot;
    for (let i = 0; i < n; i++) {
      const seed = i * 2.399;
      const u = (t * 0.25 + i / n) % 1;
      const y = bot + u * span;
      const x = g.x + Math.sin(seed * 3.1 + t * 1.5 + u * 4) * r * 0.75;
      const a = Math.sin(Math.PI * u);
      const s = Math.max(7, (16 + 8 * ((i * 7) % 3)) * z) * (0.6 + 0.4 * a);
      ctx.globalAlpha = 0.85 * a;
      heart(ctx, sx(x), sy(y), s, ['#ff5c8a', '#ff8fb1', '#ff3d6e', '#ffc2d6'][i % 4]);
    }
    ctx.globalAlpha = 1;
  }
  return { sky, trees, swirls, markers, aim, brink, minimap, hud };
}

export function clock(t) {
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (w <= 0) return;
  r = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

/** A heart, centred on (x, y), s across. */
export function heart(ctx, x, y, s, col) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x - s * 0.6, y - s * 0.05, x - s * 0.45, y - s * 0.55, x, y - s * 0.25);
  ctx.bezierCurveTo(x + s * 0.45, y - s * 0.55, x + s * 0.6, y - s * 0.05, x, y + s * 0.35);
  ctx.fill();
}
