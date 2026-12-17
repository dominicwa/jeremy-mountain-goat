# AGENTS.md

Technical notes for anyone (human or AI agent) working on this repo. Read before changing code.
Plans and priorities live in [PLAN.md](PLAN.md).

## The shape of the code

- Plain modern JavaScript (ES modules), Canvas 2D, Web Audio and the Gamepad API. No framework,
  no game engine and no runtime dependencies. esbuild is the only dev dependency.
- `npm run dev` serves `src/` directly as native ES modules. `npm run build` bundles everything
  (CSS and JS inlined) into one self-contained `dist/index.html`.
- The game mounts with `start(container)` in `src/game.js`, which returns `{ stop }`.
  `window.jeremy` (from `src/main.js`) is a console handle: `jeremy.game.teleport(i)` (stand
  him on platform i), `jeremy.game.play(chapter, level)`, `jeremy.GOAT`, `jeremy.TERRAIN`,
  `jeremy.EASY`, `jeremy.HARD` and `jeremy.CAMERA`.

| Path | What |
|---|---|
| `src/config.js` | Every gameplay number (`TERRAIN`; `EASY` and `HARD`, the easiest and hardest levels, blended by `levelParams(level, chapter)` through `difficulty()`; `GOAT`; `CAMERA`; `SCORE`) and the Tuning panel's sliders (`TUNING_TABS`) |
| `src/chapters.js` | The eight chapters: each one's look (sky, ranges, rock, cover, trees, landmark, props, animals, weather), its `TERRAIN` overrides and spike `style`, and its `hazards` with the level each starts at (`hasHazard`) |
| `src/sim/terrain.js` | A level: platforms (the summit, groups of spikes, the finish), canyons between the groups, wind swirls (`gusts`, `windAt`) in the canyons; the rock as a field on a grid (positive inside rock); trees; `sample`, `normalAt`, `groundAt`, `surfaceY`, `platformAt`, `reachable` |
| `src/sim/goat.js` | Jeremy: standing (aiming, charging, jumping), walking (to safe footing, or along a ledge), teetering at an edge (tap Jump to lean back), hanging off a lip (tap to haul up), flying (opening and curling, turning, gliding, the wind), tumbling; landings, grabs, strandings and deaths |
| `src/sim/animals.js` | The beasts on each summit (`beasts` in a chapter): bears and leopards charge and maul, cows squirt milk, the rest butt him off |
| `src/sim/powers.js` | Using power-ups in the simulation: the parachute (and the rescue helicopter, `g.heli`, when it comes down in a canyon), the poopy pill, the rainbow rocket (`g.ride` riding it, `g.rk` flying on without him: loops, the catch for ×2, `stepRocket`, the powder that leaves `g.rainbow`), the ladder (stopped by the player: `ladderZone`, `stopLadder`; each goes out at its own speed), the bajo sexto's tune, notes that cushion falls and the giant bajo swing (`g.arc`, `golfPath`, `g.golf`), the jar of tadpoles (`g.frog`: big jumps, wobbly, `trip`), Mum's photo (`g.love`: heart winds, `heartAt`, `heartLift`); `safeReset` |
| `src/powerups.js` | The power-ups (core and rare), and `offer`, the three to choose from every `SCORE.powerEvery` points |
| `src/sim/hazards.js` | Eagles and condors: where each patrols, and where it is at any time (`birdAt`, from the clock alone) |
| `src/sim/rng.js` | Seeded randomness and 1D and 2D noise |
| `src/input/input.js` | Gamepad (standard mapping), keyboard and touch into one input record; the keyboard's controls (`ACTIONS`, changeable: `settings.keys` holds what differs from `DEFAULT_KEYS`) |
| `src/input/touch.js` | The touch controls drawn over the game: a stick, Jump, Use, Switch, Look Ahead, walking and Pause (after a fall only Jump and Pause, and a tap on the game counts: `tapPressed`) |
| `src/audio/synth.js` | Every sound, synthesised: bleats, hooves, thuds, crunches, splats, wind, the swirls' roar, chimes |
| `src/audio/music.js` | The music player: reads patterns (a character a sixteenth note), plays them through its synthesised instruments (`INST`) with reverb and echo, crossfades songs (`want(name)`) |
| `src/audio/songs.js` | The songs as note data: `intro` on the title menu, one per chapter keyed by the chapter's `id`, the opening's, the `finale` and `disco` (a rainbow coat) |
| `src/render/terrain.js` | The rock, painted pixel by pixel into cached chunks at two levels of detail: each chapter's `stone` (faceted cells lit as planes, cracks, bands, moss, gloss) |
| `src/render/powers.js` | The power-ups drawn: parachute, rocket and its rainbow, ladder, music notes (round him or in an arc), the giant bajo (`drawGolf`), the tadpole jar, the hearts around him |
| `src/render/icons.js` | The power-ups' icons, drawn (`drawIcon`; `iconURL` for the choice cards), and `drawNote` |
| `src/render/mum.js` | The five photos of Jeremy's Mum (`drawMumPhoto`), which `game.js` zooms up to fill the screen |
| `src/render/finale.js` | The ending, after Everest's last level: a scripted scene in time with the `finale` song (the climb into the mist, Mum, the hug, the pull-out, The End, the cow) |
| `src/render/opening.js` | The opening, before a new journey: a scripted scene with three songs (`picnic`, `river`, `herd`; `song` says which): the picnic, the butterfly, the river, the cows, growing up, the dream, It Begins… |
| `src/render/postcard.js` | Each chapter's postcard for the map, drawn with the scene and world painters |
| `src/render/body.js` | Jeremy's body: a ragdoll of points and sticks pulled into poses from the simulation (a four-legged walk, the glide, curled up), floppy tumbling, limp and breaking apart dead; drawn from its points |
| `src/render/art.js` | His colours and the wool's scalloped circles |
| `src/render/fx.js` | Dust, snow, spray and blood; blood stains and pools; organs, eyes and horns flying; floating words |
| `src/render/scene.js` | Sky, distant ranges, trees, the swirls, the level sign and flag, the aim arrow, the teetering and hanging meters, the HUD and the course map |
| `src/render/world.js` | A chapter's look around the rock: its landmark in the distance (on a layer of its own), trees, props, animals, the rock's details (grass, flowers, stones, cracks, drips, icicles, worms; `grassAt` for grazing), the birds and the weather |
| `src/render/critters.js` | The animals, and the eagle (ported from Biplanes 2026) and condor |
| `src/ui/` | Menus (`menu.js`: a fixed title and buttons with the middle scrolling; Esc or B picks Back), Jeremy's Journey's world map (`map.js`), the Tuning panel (`tuning.js`: the ` key, or `?dev`), the title logo (`logo.js`, an SVG) and its head come alive (`logohead.js`: a canvas over the logo's head that turns and sings with the title song's bleat, `music.position('intro')`; Mum behind him while a saved journey has seen the ending, `won` in its slot) |
| `src/net/scoreboard.js` | Runs' scores: kept in the browser, and on a Pilot Server's scoreboard when one serves the game (for the player the Pilot Arcade logged in: `findPlayer`, from the page's `pilot-player` and `pilot-token` tags; anyone else is a guest) |
| `src/version.js` | `VERSION`, the same as package.json's (a test checks) |
| `icons/` | The app icon (`icon.svg`, inlined by the build as the favicon) |
| `scripts/` | Dev server, build, the release zip (`zip.js`), the Pilot Server package (`package.js`, `ziplib.js`), smoke test, screenshots, the gallery, the arcade art (`art.js`) and the README's logo (`logo.js`) |
| `art/` | Pictures of each chapter for a Pilot Server's arcade page background (`npm run art` draws them with the game's renderer; the package carries them in `gallery/`) |
| `docs/` | `online.md` (the game's side of the Pilot Server), `screenshots/` for the README, `gallery/v<version>/` (ten staged shots of each release), `logo.svg` and `mum.jpg` |
| `test/` | `node:test` tests of the mountains and of Jeremy's physics |

## Rules that will bite you

1. **World y points up.** The renderer flips it (`sy(y)`). Jeremy's own frame is x forward, y
   up from his body's centre; `th` is his nose angle in the world and `facing` flips him.
2. **The simulation runs at a fixed 120 Hz** (`TICK`). `src/sim/` never touches the DOM, the
   screen or the speakers: it reports what happened as events (`ev.push({ type, … })`) and
   `game.js` turns them into sound and spectacle. Keep it that way so the tests can run it.
3. **Levels are built from the seed, `TERRAIN` (with the chapter's overrides) and the level's parameters alone** (`mulberry32`
   and `noise1`, never `Math.random()` in `src/sim/`), so a seed always builds the same levels.
   Effects, Jeremy's ragdoll body and audio may use `Math.random()`: they never change the game.
4. **Gameplay numbers belong in `src/config.js`**, not as constants in the code. Add a slider to
   a tab of `TUNING_TABS` when it's worth tuning by hand. Saved tuning (localStorage) only
   overrides the keys it holds.
5. **Keep the bundle self-contained**: no runtime dependencies, no asset files to fetch. Art is
   drawn in code and sound is synthesised.
6. **Settings, tuning and best times are saved in `localStorage`**, wrapped in try/catch.
7. **Every level must stay passable.** Neighbouring spikes are within a jump, and every canyon
   can be glided across: easy levels comfortably, the hardest only just. A test searches for a
   pilot that crosses levels 1 and 4; after changing the swirls, the glide or the canyons, also
   check the hardest levels by hand or with a longer search.
8. **The simulation decides, the body only shows.** `src/render/body.js` follows `g` (where he is,
   his angle, his legs' openness, his gait) and reacts to events; nothing in it feeds back.

## Repo conventions

- Labels in the game are in Capital Case ("Back to Checkpoint"), with small words like "to"
  and "and" kept small.
- Bump the version (`package.json`, `package-lock.json` and `src/version.js`) at the start of each
  new version, to the one being worked towards. A Pilot Server port takes runs only from the
  version it runs.
- This repo is public. Keep claude.ai links (session or project links) out of files, commit
  messages and PR descriptions.
- `README.md` is partly written by hand by the owner. Change only what's needed to keep it
  accurate, keep its voice, and point out README changes in the PR so they get reviewed.
- Online: the Pilot Server serves the package (`npm run package`) and puts
  `<meta name="pilot-server">` in the page; players log in on its Pilot Arcade, which puts `pilot-player` and `pilot-token` in the page of a game launched from it, and the game posts runs with that token (a guest's stay in the browser). Its
  side lives in the pilot-server repo (`internal/biplanes/solo.go`). Keep the simulation plain
  and deterministic so split-screen and online play can come later.
- Progress is saved in three slots (`{ at, slots }` under one key), each with one index
  (`unlocked`: chapter and level counted together); best times and high scores are keyed by
  seed, chapter and level. Running out of lives goes back to the start of the chapter.
- Gore is off unless the page has `<meta name="pilot-gore" content="on">` (a Pilot Server
  port's Gore setting); then it's on and the player is asked the first time.
- Bomb Pulls (`BOMB` in config.js, `bomb` in `src/sim/goat.js`, drawn by `src/render/bomb.js`) are
  a setting, off unless the player turns them on or the page has `<meta name="pilot-bomb-pulls" content="on">`
  (a Pilot Server port's Bomb Pulls setting). The game sets `g.bombs` from it each step.
- A phone held upright (portrait, coarse pointer) gets `.rotate`, asking to turn it sideways, and
  the game waits: `frame` steps nothing, and a level being played goes to the pause menu.
- Exit Game (red, on the title menu) shows only when the page has `<meta name="pilot-exit" content="…">`
  (a Pilot Server port's Exit Game setting); it goes to that address, the Pilot Arcade ("/" if empty).

## Build and test

```sh
npm install
npm test        # mountains and physics
npm run build   # dist/index.html
npm run smoke   # build, play headless in Chromium, screenshots in shots/ (needs playwright)
npm run screenshots  # refresh docs/screenshots/ and docs/logo.svg (needs playwright)
npm run gallery      # 10 staged shots of this release in docs/gallery/v<version>/ (needs playwright)
npm run zip     # dist/jeremy-mountain-goat-v<version>.zip, the release download
npm run package # dist/jeremy-mountain-goat-<version>.pilot.zip, for a Pilot Server (a one-player package)
npm run art     # redraw art/, the arcade page backgrounds the package carries (needs playwright)
```

Playwright isn't a dependency: use a global install (`NODE_PATH=$(npm root -g) npm run smoke`).

## Release checklist

Every push to `main` runs the tests and publishes `dist/` to GitHub Pages
(`.github/workflows/pages.yml`). A new `version` in `package.json` also creates a GitHub release
`v<version>` with the zip and the Pilot Server package attached. So, in the release PR:

1. Check `version` in `package.json` and `VERSION` in `src/version.js` (bumped when the version's work began; a test checks they match).
2. Run `npm test` and `npm run smoke`.
3. Refresh the screenshots: `npm run screenshots`, then check them and commit `docs/screenshots/`.
   Take the release's gallery too (`npm run gallery`) and commit `docs/gallery/v<version>/`, for the owner to pick README pictures from.
4. Update `README.md`, `PLAN.md` (tick off what shipped) and these notes for anything that changed.
5. **Ask the owner to review `README.md` specifically** before merging, since they edit it themselves.
6. Merge. The workflow deploys to Pages and publishes the release zip and package. Then install
   the package on the Pilot Server (its admin page, Games, from the release's address), so its
   players get the new version. The pilot-server repo's tests pin a commit of this one
   (`JEREMY_REF`); move the pin when the game's side of the scoreboard changes.
