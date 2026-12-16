# Online Scoreboards

Jeremy is a one-player game, so there are no online matches. What's online is the scoreboard:
pilots sign in with a reserved name and their runs go on a board shared with everyone else
playing. That runs on the **Pilot Server**, a separate project: one Go program that runs games
given to it as packages (it also runs [Biplanes 2026](https://github.com/dominicwa/biplanes-2026)'s
online matches). This page is the game's side: what a run sends, the package, and pointing a
copy of the game at a server. How to run and deploy the server is in its own repo.

## Where it's online

Only in the copy of the game a Pilot Server serves. The server puts a
`<meta name="pilot-server">` tag in the page it serves, and the game finds the server from it.
Every other copy (GitHub Pages, the release zip, `npm run build`) has no tag, so it shows no
sign-in and keeps scores in the browser only.

For development, `?server=http://localhost:8787` on the game's address (as with `npm run dev`)
points it at a server.

The server can also put `<meta name="pilot-gore" content="on">` in the page (a port's **Gore**
setting). Then the gore is on, and the player is asked about it the first time they play.
Without it, the gore is off and nobody is asked.

Likewise `<meta name="pilot-bomb-pulls" content="on">` (a port's **Bomb Pulls** setting) starts the
game with Bomb Pulls on, and `<meta name="pilot-exit" content="…">` (its **Exit Game** setting)
adds a red Exit Game button to the title menu, which goes to that address, relative to the page: the Pilot Arcade
(the server writes `../../`, from `play/<id>/`; `/` when it's empty).

## Pilots and runs

- **Pilots.** A name is free until someone reserves it with a **Pilot Code**. It's the same name
  and code as in every other game on that server (Biplanes 2026's included). The browser keeps a
  session after signing in, so it's remembered next time. Signing in is moving to the Pilot
  Arcade, so the game no longer asks for a name and code itself: it posts runs for a pilot whose
  session it already has, and can sign them out from the Scoreboard.
- **Runs.** A run ends when Jeremy runs out of lives. Its score is always kept in the browser
  (the best ten). When a pilot is signed in, it also goes to the server with the game's
  version and how far the run got (chapter and level). A server takes runs only from the version
  of the game it serves; a run from another version is kept in the browser and the player is told why it didn't go on the board.
- **Scoreboards.** **This Week**, **This Month** and **All Time**, each ranked by a pilot's best
  run.

All of this is in `src/net/scoreboard.js`. It's plain HTTP (JSON), with nothing to keep open:

```
POST api/login      { name, code }                      → { state: new | ok | wrong | locked | short | noname, token }
POST api/resume     { token }                           → { name, best } or { state: out }
POST api/logout     { token }
POST api/run        { token, version, score, detail }   → { ok, best, rank } or { error }
GET  api/scoreboard?period=week|month|all&me=<name>
GET  api/status     (every minute while the game is open, so the server can count who's playing)
```

## The package

`npm run package` builds the game for a Pilot Server: unpacked in
`dist/games/jeremy-mountain-goat/<version>/` (point a server's `PILOT_GAMES` at `dist/games` to
try it) and zipped as `dist/jeremy-mountain-goat-<version>.pilot.zip`, which every release has
attached. A server installs it from that address on its admin page.

```
manifest.json   kind jeremy-mountain-goat, title, version, players 1, the <meta> it gets (pilot-server) and gallery
web/            the built game (index.html) and its icon, which the server serves
gallery/        pictures of each chapter's mountains (1920×1080 WebP), for the server's arcade page background
```

The gallery's pictures are in `art/`, drawn with the game's own renderer by `npm run art`
(`scripts/art.js`: Jeremy on a summit in each chapter, with no HUD). Run it again when the
chapters' look changes, and commit `art/`.

There's no `sim.js` in it, unlike Biplanes 2026's package: with one player and no matches, the
server doesn't run the game. That also means it can't check a run was played honestly; the
scoreboard is for fun.
