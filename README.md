[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/0xsolsepatu/ember-reach/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/0xsolsepatu/ember-reach/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

# Ember Reach

A complete, original space exploration game for the [make.fun "Make the best space exploration game" competition](https://make.fun/c/best-space-exploration-game-20261204-1200). Pilot the survey ship **SSV Kestrel** across the Ember Reach and chart it in one 6-minute survey run.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static server — the game loads nothing over the network).

- **WASD / arrow keys** — thrust (the ship drifts; plan your burns)
- **E (hold)** — scan a nearby planet or anomaly to survey it
- **Click** — set a waypoint on the sector map
- **M** — mute

Survey 9 sites, mine ore by drifting slowly through the asteroid belts, and dock slow at **Lantern Depot** to refuel and sell ore for credits. Watch your fuel: thrusting burns it, the star Ember's flare zone burns hull and fuel, and gold **F** caches are scattered through the sector. The survey window closes after 6:00 — your score is data, credits, sites surveyed and ore aboard, ranked from Void Drifter to Master of the Reach.

## What is in this repo

- `game/` — the game as static files: `index.html`, `style.css` and `src/` (one clear job per file: `config`, `random`, `world`, `ship`, `scan`, `log`, `audio`, `input`, `render`, `shots`, `main`). No libraries, no network requests, all sound synthesized with WebAudio.
- `screenshots/` — 4 real renders of the game's own code (cover first): scanning Cinder, mining the Shattered Belt, docked at Lantern Depot, and the Hushed Signal anomaly.
- `main.ts` — the hand-in program (Node 22): copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the kit's library, unchanged.

Run the hand-in locally with:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Everything here — idea, art, sounds, music and names — is original, written for this entry.
