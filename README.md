# Tumbleworks — Build, Drop, Wreck

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/hrd04-ai/physics-sandbox-20261129/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/hrd04-ai/physics-sandbox-20261129/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

Bounty: https://make.fun/bounty/best-physics-sandbox-game-20261129-0300

A complete 2D physics sandbox in a cozy workshop. Spawn crates, planks, girders, balls, wheels, stones, TNT, rockets, balloons and one very fragile egg. Stack towers, weld wheels to a plank and ignite the rocket, drop a girder on a pyramid, or set off the TNT and watch the whole thing come down. Every part is a real rigid body with weight, friction and bounce, simulated by a hand-written impulse engine.

All art is drawn in code on Canvas 2D, all sounds are synthesized with WebAudio. No external assets, no network requests — plays offline in desktop Chrome from `game/index.html`.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static server). Pick a tool and a part, then click the yard.

| Control | Action |
|---|---|
| Click (Build) | Place the selected part |
| R / mouse wheel | Rotate the part before placing |
| Drag tool | Grab a part and throw it |
| Weld tool | Click two parts to bolt them together |
| Blast tool | Explosion at the cursor |
| Erase tool | Remove a part |
| F | Ignite / cut all rockets |
| P / T | Pause / slow motion |
| G | Toggle grid snap |
| C | Clear the yard |
| 1–5 | Switch tools |

## Challenges

- **Stack Master** — stack crates above the dashed line and hold for 2 seconds.
- **Basket Shot** — get a ball into the hoop: throw it, launch it, or blast it in.
- **Demolition** — bring the preset tower down until its top crate falls below the line.

Presets (Tall Tower, Cart & Ramp, Pyramid, Bridge) give you something worth wrecking in one click. Gravity can be Earth, Moon or Zero-G.
