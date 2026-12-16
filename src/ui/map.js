// The Chapters page: a map of the world with each chapter's place on it, the line Jeremy has
// travelled through the places he has reached, and Jeremy himself trotting along it to the
// newest. The pins are the menu's own buttons, moved onto the map, so the keyboard and the
// gamepad choose between them as on any menu.
import { h } from './menu.js';
import { drawHead } from '../render/art.js';

const TAU = Math.PI * 2;
// the map shows longitudes -180..180 and latitudes N..S (equirectangular)
const N = 78, S = -76;
export const PLACES = { alps: [8, 46], rockies: [-116, 51], andes: [-72.5, -13], sahara: [31, 30], zhangjiajie: [112, 27], fuji: [138.7, 35.4], antarctica: [-62, -64], everest: [83, 31] };

// the land, very roughly: [lon, lat, lon, lat, ...]
const LAND = [
  // North America
  [-168, 66, -162, 70, -140, 70, -125, 70, -95, 72, -80, 73, -62, 66, -55, 52, -66, 45, -70, 42, -76, 35, -81, 31, -80, 25, -83, 29, -90, 29, -97, 26, -97, 21, -92, 18, -87, 21, -88, 16, -83, 10, -79, 8, -80, 7, -86, 12, -92, 15, -105, 20, -110, 24, -115, 30, -117, 33, -124, 40, -124, 48, -130, 54, -140, 60, -152, 58, -165, 54, -158, 58, -166, 62],
  // Greenland, Iceland
  [-55, 60, -44, 60, -20, 70, -18, 80, -40, 83, -65, 80, -73, 77, -58, 75, -52, 68],
  [-24, 64, -14, 64, -15, 66.5, -22, 66.5],
  // South America
  [-80, 8, -72, 12, -62, 11, -52, 5, -35, -5, -38, -13, -40, -22, -48, -26, -53, -34, -58, -38, -65, -42, -66, -48, -70, -53, -74, -52, -73, -40, -71, -30, -70, -18, -76, -14, -81, -6, -80, -1, -77, 4],
  // Europe and Asia
  [-9, 37, -9, 43, -2, 44, -4, 48, 2, 51, 8, 54, 10, 57, 5, 59, 6, 62, 14, 67, 24, 71, 30, 70, 42, 67, 60, 69, 70, 73, 80, 73, 100, 77, 113, 74, 130, 71, 150, 71, 170, 70, 180, 67, 170, 60, 162, 56, 156, 51, 155, 57, 142, 59, 136, 54, 141, 48, 135, 43, 129, 41, 129, 35, 126, 37, 125, 40, 121, 39, 122, 31, 120, 26, 110, 21, 108, 17, 109, 12, 105, 9, 100, 13, 100, 7, 103, 1, 98, 8, 98, 16, 94, 17, 92, 22, 87, 21, 80, 15, 77, 8, 73, 17, 72, 21, 67, 25, 58, 24, 59, 22, 55, 17, 44, 12, 43, 15, 39, 22, 34, 28, 34, 31, 35, 33, 36, 36, 27, 37, 26, 40, 23, 40, 22, 37, 20, 40, 19, 42, 13, 45, 12, 44, 16, 41, 18, 40, 16, 38, 15, 40, 11, 42, 8, 44, 3, 43, 3, 41, 0, 39, -1, 37, -5, 36],
  // Britain, Ireland
  [-5, 50, 1, 51, 2, 53, -2, 56, -2, 58.5, -5, 58.5, -6, 56, -3, 54, -5, 52],
  [-10, 52, -6, 52, -6, 55, -8, 55],
  // Africa, Madagascar
  [-17, 21, -16, 13, -12, 7, -8, 4, 0, 5, 8, 4, 10, 2, 9, -2, 12, -6, 13, -12, 12, -17, 15, -27, 18, -34, 20, -35, 26, -34, 32, -28, 35, -22, 35, -18, 40, -15, 40, -10, 39, -4, 42, 0, 51, 11, 44, 11, 38, 18, 34, 28, 32, 31, 25, 32, 20, 32, 19, 30, 10, 34, 11, 37, 3, 37, -2, 35, -6, 36, -10, 30, -13, 27],
  [44, -25, 47, -25, 50, -15, 49, -12, 44, -16],
  // Japan, Taiwan, the islands of the south-east, Australia, New Zealand
  [130, 31, 132, 34, 135, 34, 140, 35, 141, 38, 142, 41, 140, 41, 139, 38, 136, 37, 133, 35.5, 130, 34],
  [140, 42, 145, 43, 142, 46],
  [95, 5, 106, -6, 104, -6, 96, 2], [105, -6, 114, -7, 114, -8.5, 106, -7.5],
  [109, 1, 117, 7, 119, 1, 116, -4, 110, -3], [131, -1, 141, -3, 150, -10, 141, -9, 136, -5],
  [114, -22, 115, -34, 118, -35, 124, -33, 131, -31, 135, -35, 138, -35, 140, -38, 147, -38, 150, -37, 153, -28, 153, -25, 146, -19, 142, -11, 141, -17, 136, -12, 131, -12, 126, -14, 122, -18],
  [172, -34, 178, -38, 175, -41, 171, -46, 167, -46, 172, -41],
  [-85, 22, -74, 20, -78, 22.5],
  // Antarctica
  [-180, -78, -150, -76, -100, -73, -75, -72, -62, -64, -57, -63.5, -65, -70, -60, -75, -30, -77, 0, -70, 40, -68, 80, -67, 120, -66, 160, -70, 180, -77, 180, -90, -180, -90],
];
// seas within the land
const SEA = [
  [-95, 59, -88, 56, -80, 52, -77, 58, -78, 62, -86, 64, -93, 62], // Hudson Bay
  [28, 41.5, 41, 41, 41, 43, 37, 45, 30, 46, 28, 43], // Black Sea
  [47, 37, 54, 37, 53, 42, 51, 47, 47, 45], // Caspian
  [10, 54, 14, 54, 22, 55, 22, 60, 30, 60, 22, 61, 22, 65, 17, 62, 19, 59, 16, 56, 12, 56], // Baltic
];

/** A map for the chapters. from: the chapter Jeremy was at last time; reached: the newest open. */
export function createMap(chapters, { reached, from, done }) {
  const cv = h('canvas', { class: 'map-canvas' });
  const pins = h('div', { class: 'map-pins' });
  const el = h('div', { class: 'map' }, cv, pins);
  const at = (i) => PLACES[chapters[i].id];
  const X = (lon) => (lon + 180) / 360, Y = (lat) => (N - lat) / (N - S);
  let raf = 0, t0 = 0, focusI = -1, W = 0, H = 0;
  const travel = Math.max(0, reached - from); // legs to walk this time
  const LEG = 1.4; // seconds a leg takes

  /** Points along the leg from place a to place b, as fractions of the map; it bows north and
   *  takes the short way round, so Japan to Antarctica crosses the Pacific. */
  function leg(a, b, u) {
    let [x0, y0] = at(a), [x1, y1] = at(b);
    if (x1 - x0 > 180) x1 -= 360; else if (x0 - x1 > 180) x1 += 360;
    const d = Math.hypot(x1 - x0, y1 - y0);
    let lon = x0 + (x1 - x0) * u, lat = y0 + (y1 - y0) * u + Math.sin(Math.PI * u) * d * 0.15;
    lon = ((lon + 540) % 360) - 180;
    return [X(lon), Y(lat)];
  }

  function shape(ctx, pts) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i += 2) ctx[i ? 'lineTo' : 'moveTo'](X(pts[i]) * W, Y(pts[i + 1]) * H);
    ctx.closePath();
  }

  function draw(now) {
    const r = cv.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (r.width && (cv.width !== Math.round(r.width * dpr))) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
    W = cv.width; H = cv.height;
    const ctx = cv.getContext('2d');
    const t = Math.max(0, (now - t0) / 1000); // the first frame can be stamped before start()
    // the sea, with a few lines of latitude, then the land with a soft coast
    const sea = ctx.createLinearGradient(0, 0, 0, H);
    sea.addColorStop(0, '#9cc4d8'); sea.addColorStop(0.5, '#7fb2cc'); sea.addColorStop(1, '#a9cad9');
    ctx.fillStyle = sea; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1 * dpr;
    for (let lat = -60; lat <= 60; lat += 30) { ctx.beginPath(); ctx.moveTo(0, Y(lat) * H); ctx.lineTo(W, Y(lat) * H); ctx.stroke(); }
    for (let lon = -150; lon <= 150; lon += 30) { ctx.beginPath(); ctx.moveTo(X(lon) * W, 0); ctx.lineTo(X(lon) * W, H); ctx.stroke(); }
    ctx.lineJoin = 'round';
    for (const p of LAND) { shape(ctx, p); ctx.strokeStyle = 'rgba(240,248,252,0.5)'; ctx.lineWidth = 5 * dpr; ctx.stroke(); }
    for (const p of LAND) { shape(ctx, p); ctx.fillStyle = '#e7dcb8'; ctx.fill(); ctx.strokeStyle = '#b9a77a'; ctx.lineWidth = 1.2 * dpr; ctx.stroke(); }
    for (const p of SEA) { shape(ctx, p); ctx.fillStyle = '#86b6cd'; ctx.fill(); }
    // ice on the poles
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; shape(ctx, LAND[LAND.length - 1]); ctx.fill();
    shape(ctx, LAND[1]); ctx.fill();

    // the travelled line: done legs solid-dashed, the leg being walked drawn as he goes
    const walked = travel ? Math.min(travel, t / LEG) : 0;
    const pos = from - 1 + walked; // where Jeremy is, in chapters from 0
    ctx.setLineDash([7 * dpr, 6 * dpr]); ctx.lineCap = 'round';
    for (let i = 0; i < reached - 1; i++) {
      const end = Math.max(0, Math.min(1, pos - i));
      ctx.strokeStyle = '#b8322a'; ctx.lineWidth = 3 * dpr;
      let last = null;
      ctx.beginPath();
      for (let k = 0; k <= 40 * end; k++) {
        const [x, y] = leg(i, i + 1, k / 40);
        if (!last || Math.abs(x - last[0]) > 0.5) ctx.moveTo(x * W, y * H); else ctx.lineTo(x * W, y * H);
        last = [x, y];
      }
      ctx.stroke();
      // the rest of a leg he hasn't walked yet: faint
      if (end < 1) {
        ctx.strokeStyle = 'rgba(184,50,42,0.25)'; ctx.beginPath(); last = null;
        for (let k = Math.floor(40 * end); k <= 40; k++) {
          const [x, y] = leg(i, i + 1, k / 40);
          if (!last || Math.abs(x - last[0]) > 0.5) ctx.moveTo(x * W, y * H); else ctx.lineTo(x * W, y * H);
          last = [x, y];
        }
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);

    // Jeremy, trotting along the line (or standing, bobbing, where he's got to)
    const i0 = Math.min(chapters.length - 1, Math.floor(pos)), u = pos - i0;
    const [jx, jy] = i0 < chapters.length - 1 && u > 0 ? leg(i0, i0 + 1, u) : [X(at(i0)[0]), Y(at(i0)[1])];
    const moving = travel && walked < travel;
    const bob = moving ? Math.abs(Math.sin(t * 12)) * 4 : Math.sin(t * 2) * 1.5;
    head(ctx, jx * W, jy * H - (40 + bob) * dpr, 15 * dpr, moving ? Math.sin(t * 12) * 0.15 : 0, t);
    if (travel && walked >= travel && !arrived) { arrived = true; done && done(); }
    raf = requestAnimationFrame(draw);
  }
  let arrived = false;

  /** Jeremy's head, with his shadow on the map below. */
  function head(ctx, x, y, s, tilt, t) {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(x, y + 30 * s / 11 + s * 0.2, s * 0.9, s * 0.25, 0, 0, TAU); ctx.fill();
    drawHead(ctx, x, y, s, { tilt, blink: (t % 3.5) < 0.12 });
  }

  /** Put the menu's pin buttons at their places. */
  function place(btn, i) {
    const [lon, lat] = at(i);
    btn.style.left = `${X(lon) * 100}%`; btn.style.top = `${Y(lat) * 100}%`;
    pins.append(btn);
  }

  function start() { t0 = performance.now(); raf = requestAnimationFrame(draw); }
  function stop() { cancelAnimationFrame(raf); }
  return { el, place, start, stop, get focus() { return focusI; } };
}
