// The scoreboard. Runs' final scores are always kept in this browser; when a Pilot Server
// serves the game (it puts <meta name="pilot-server"> in the page), a player logged in on its
// Pilot Arcade has their runs go on its scoreboard too. The arcade tells the game who's playing
// in the page it launches: <meta name="pilot-player"> (their name) and <meta name="pilot-token">
// (their session), the same in every game on that server. Anyone else plays as a guest, with
// nothing kept on the server. ?server=<address> points a copy elsewhere (npm run dev) at a server.
import { VERSION } from '../version.js';

const KEY = 'jeremy-mountain-goat.runs';
const OLD_PILOT = 'jeremy-mountain-goat.pilot'; // kept before the Pilot Arcade signed players in
const KEEP = 10;
const PING = 60_000; // how often an open game tells the server it's being played

/** Where the Pilot Server is ('' for nowhere: local play only). */
function serverBase() {
  try {
    const q = new URLSearchParams(location.search).get('server');
    if (q) return q.replace(/\/?$/, '/');
  } catch { /* no location */ }
  const meta = typeof document !== 'undefined' && document.querySelector('meta[name="pilot-server"]');
  if (!meta) return '';
  // empty: the server is at the game's own folder, wherever a proxy put it
  return new URL(meta.getAttribute('content') || './', location.href).href.replace(/\/?$/, '/');
}

/** Who's playing: the player the Pilot Arcade logged in ({ name, token }), or null for a guest. */
export function findPlayer(doc = typeof document !== 'undefined' ? document : null) {
  const meta = (n) => doc?.querySelector(`meta[name="${n}"]`)?.getAttribute('content')?.trim() || '';
  const name = meta('pilot-player'), token = meta('pilot-token');
  return name && token ? { name, token } : null;
}

export function createScoreboard() {
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
  const base = serverBase();
  let pilot = base ? findPlayer() : null; // { name, token, best }
  try { localStorage.removeItem(OLD_PILOT); } catch { /* no storage */ }

  async function call(path, body) {
    const r = await fetch(base + path, body ? { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body) } : {});
    const j = await r.json().catch(() => ({}));
    return { status: r.status, ...j };
  }

  if (base) {
    const ping = () => call('api/status').catch(() => {});
    ping();
    setInterval(ping, PING);
    // the arcade's token: a guest if the server no longer knows it (logged out since)
    if (pilot) call('api/resume', { token: pilot.token }).then((r) => { if (r.state === 'out') pilot = null; else if (r.name) { pilot.name = r.name; pilot.best = r.best; } }).catch(() => {});
  }

  return {
    /** Is there a Pilot Server (and its scoreboard)? */
    get online() { return !!base; },
    /** The player logged in on the Pilot Arcade ({ name, best }), or null for a guest. */
    get pilot() { return pilot && { name: pilot.name, best: pilot.best || 0 }; },

    /** A run's end: its score and how far it got. Kept here; and on the server when logged in,
     *  resolving to { ok, best, rank } or { error } (login, version, score, soon). */
    async submit(score, chapter, level) {
      if (!(score > 0)) return { error: 'none' };
      const runs = load();
      runs.push({ score, chapter, level, at: Date.now() });
      runs.sort((a, b) => b.score - a.score);
      try { localStorage.setItem(KEY, JSON.stringify(runs.slice(0, KEEP))); } catch { /* no storage */ }
      return this.post(score, chapter, level);
    },
    /** Put a run on the server's scoreboard. */
    async post(score, chapter, level) {
      if (!base) return { error: 'offline' };
      if (!pilot) return { error: 'login' };
      try {
        const r = await call('api/run', { token: pilot.token, version: VERSION, score, detail: { chapter, level } });
        if (r.status === 401) pilot = null;
        if (r.ok && pilot) pilot.best = r.best;
        return r;
      } catch { return { error: 'network' }; }
    },

    /** The server's board: period is week, month or all. */
    async board(period = 'week') {
      return call(`api/scoreboard?period=${period}${pilot ? '&me=' + encodeURIComponent(pilot.name) : ''}`);
    },

    /** The best runs in this browser, best first. */
    top() { return load(); },
  };
}
