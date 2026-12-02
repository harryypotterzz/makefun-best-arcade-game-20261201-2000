# makefun-best-arcade-game-20261201-2000

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/harryypotterzz/makefun-best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/harryypotterzz/makefun-best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

SPORESTORM — Pip, the last gardener-drone, defends the luminous garden against waves of spore-creatures. Shoot the spores, catch the dew they drop, chain kills into a combo — and mind the Bloom that wakes every fifth wave.

## How to play

- **Move:** Arrow keys / WASD, or steer with the mouse (touch works too).
- **Shoot:** hold Space / Z, or hold the mouse button.
- **Goal:** clear each wave. Graze enemy bullets for bonus points, chain kills within a few seconds to raise the combo multiplier (up to x8), and catch dew drops for extra score. A rare sunpetal clears every bullet on screen.
- **Lives:** 3 sprouts, top-left. A hit costs one and resets the combo.
- **Restart:** instant — press R on the game-over screen. M mutes.

## The waves

- **Drifters** sway down slowly. **Weavers** zigzag fast from wave 2. **Spinners** hover and shoot back from wave 4. Every 5th wave a **Bloom** parks at the top and rains spores in rings.
- Wave clear pays a bonus of 100 points times the wave number.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Hand it in (writes game/, screenshots/ and dossier.json to `out/`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are real renders of this code: `shots.json` maps each file in screenshots/ to the `?shot=` scene that produced it (`start`, `play`, `boss`, `end`), with a fixed `?seed=` so the scene replays identically.

## Layout

- `game/index.html` — the page, a 1280x720 canvas.
- `game/src/config.js` — all tuning numbers and foe definitions.
- `game/src/random.js` — the seeded generator behind every replayable scene.
- `game/src/audio.js` — synthesized sound effects and music (WebAudio, no files).
- `game/src/input.js` — keyboard, mouse and touch in one place.
- `game/src/entities.js` — the drone, bullets, particles, dew and collisions.
- `game/src/enemies.js` — foe kinds and the wave spawner.
- `game/src/render.js` — all drawing, the HUD and the title / game-over screens.
- `game/src/main.js` — the loop, the state machine and the shot scenes.
- `main.ts` — the hand-in program (Node 22, standard library only).

---

<sub>Entered on [make.fun](https://make.fun/?ref=tvfbjxfd&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
