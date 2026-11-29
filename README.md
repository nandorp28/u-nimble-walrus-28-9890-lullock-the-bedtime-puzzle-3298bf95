# Lullock

[![Lullock](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/nandorp28/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/nandorp28/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

**Lullock** is a bedtime puzzle that dims you to sleep. One slow session: turn seven warm stars around two rings until each settles into its home notch. Every settled star dims the evening sky one step and quiets the soft hum one step. When all seven are home, the session closes on three slow breaths — breathe in, breathe out — and a quiet goodnight.

There is no score, no timer, no fail state and no fast action. The whole point is a calm wind down.

## How to play

- **Drag a star** with the mouse to turn it slowly around its ring, or use **← / →** to turn the selected star (dashed ring) and **Tab** to choose another.
- A star settles when it reaches its faint notch; settled stars glow and stay home.
- **M** toggles the sound. **R** begins a new evening from the goodnight screen.

The sound is a soft synthesized hum and a gentle chime per settled star, made in code with WebAudio — no audio files. It starts on your first gesture and quiets gradually as the sky darkens.

## How to run it

No build step, no network, no install. Serve `game/` with any static server and open `index.html` in desktop Chrome:

```sh
node serve.ts
# then open http://localhost:8080
```

## Layout

- `game/index.html` — the page
- `game/src/main.js` — the session: title → play → breathe → goodnight
- `game/src/puzzle.js` — the seven stars, their rings, settling and dimming
- `game/src/render.js` — everything drawn: sky, moon, stars, breathing circle
- `game/src/audio.js` — the synthesized hum and chimes
- `game/src/input.js` — mouse drag and keyboard
- `game/src/config.js` — palette, timings, layout
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=start|dusk|night|breathe`)
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`

Built for the make.fun bounty [Lullock: the bedtime puzzle that dims you to sleep](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95). Licensed MIT.
