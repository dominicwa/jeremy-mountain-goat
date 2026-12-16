// The scoreboard. Runs' final scores are always kept in this browser; when a Pilot Server
// serves the game (it puts <meta name="pilot-server"> in the page) pilots can also sign in with
// their reserved name and Pilot Code, the same as in every game on that server, and their runs
// go on its scoreboard. ?server=<address> points a copy elsewhere (npm run dev) at a server.
import { VERSION } from '../version.js';

const KEY = 'jeremy-mountain-goat.runs';
const PILOT = 'jeremy-mountain-goat.pilot';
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

export function createScoreboard() {
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
  const base = serverBase();
  let pilot = null; // { name, token }
  try { pilot = JSON.parse(localStorage.getItem(PILOT) || 'null'); } catch { /* no storage */ }
  const keep = () => { try { if (pilot) localStorage.setItem(PILOT, JSON.stringify(pilot)); else localStorage.removeItem(PILOT); } catch { /* no storage */ } };

  async function call(path, body) {
    const r = await fetch(base + path, body ? { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body) } : {});
    const j = await r.json().catch(() => ({}));
    return { status: r.status, ...j };
  }

  if (base) {
    const ping = () => call('api/status').catch(() => {});
    ping();
    setInterval(ping, PING);
    // a kept token logs straight back in (or is forgotten if the server has)
    if (pilot) call('api/resume', { token: pilot.token }).then((r) => { if (r.state === 'out') { pilot = null; keep(); } else if (r.name) { pilot.name = r.name; pilot.best = r.best; keep(); } }).catch(() => {});
  }

  return {
    /** Is there a Pilot Server to sign in to? */
    get online() { return !!base; },
    /** The pilot signed in ({ name }), or null. */
    get pilot() { return pilot && { name: pilot.name, best: pilot.best || 0 }; },

    /** Sign in (a name nobody has is reserved with this code). Resolves to the server's answer:
     *  state is new, ok, wrong, locked (until), short, noname or denied. */
    async login(name, code) {
      const r = await call('api/login', { name, code });
      if ((r.state === 'new' || r.state === 'ok') && r.token) { pilot = { name: r.name, token: r.token }; keep(); }
      return r;
    },
    logout() {
      if (pilot) call('api/logout', { token: pilot.token }).catch(() => {});
      pilot = null;
      keep();
    },

    /** A run's end: its score and how far it got. Kept here; and on the server when signed in,
     *  resolving to { ok, best, rank } or { error } (login, version, score, soon). */
    async submit(score, chapter, level) {
      if (!(score > 0)) return { error: 'none' };
      const runs = load();
      runs.push({ score, chapter, level, at: Date.now() });
      runs.sort((a, b) => b.score - a.score);
      try { localStorage.setItem(KEY, JSON.stringify(runs.slice(0, KEEP))); } catch { /* no storage */ }
      return this.post(score, chapter, level);
    },
    /** Put a run on the server's scoreboard (after signing in, say). */
    async post(score, chapter, level) {
      if (!base) return { error: 'offline' };
      if (!pilot) return { error: 'login' };
      try {
        const r = await call('api/run', { token: pilot.token, version: VERSION, score, detail: { chapter, level } });
        if (r.status === 401) { pilot = null; keep(); }
        if (r.ok) { pilot.best = r.best; keep(); }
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
