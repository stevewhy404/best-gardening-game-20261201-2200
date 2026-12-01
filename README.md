# Sunpatch Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/stevewhy404/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/stevewhy404/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A complete, original gardening game for make.fun (`best-gardening-game-20261201-2200`).
Grow a garden through four seasons in your desktop browser — no build step, no
network requests, just static files under `game/`.

## How to play

- **Plant** seeds in the garden beds (tool `1`, or click a seed in the inventory).
- **Water** every planted bed daily with the watering can (tool `2`) — dry crops
  do not grow overnight.
- **Harvest** ripe crops when they glow gold (tool `3`), then **sell** the harvest
  (`S`) and buy better seeds in the shop.
- **End the day** (`N`) to grow watered crops overnight and turn the season
  calendar. Seasons last 8 days; crops grow twice as fast in their own season.
- Earn XP to level up and unlock Ember Pumpkin (level 2) and Star Melon (level 3).

Mouse and keyboard: arrow keys / WASD move the plot cursor, Space uses the
current tool, `Q` cycles the seed, `B` buys one of the picked seed, `H` shows
help, `M` mutes the WebAudio sound effects. Your garden is saved in the browser
(localStorage).

## The crops

| Crop | Days | Best season | Sells for |
| --- | --- | --- | --- |
| Sunpetal | 2 | Spring, Summer | 6 coins |
| Frost Lettuce | 2 | Winter, Spring | 8 coins |
| Moonberry | 3 | Summer, Autumn | 12 coins |
| Ember Pumpkin | 4 | Autumn | 22 coins |
| Star Melon | 5 | Summer | 35 coins |

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Layout

- `game/index.html` — the page; `game/src/main.js` boots the loop
- `game/src/config.js` — crops, seasons, tuning and palette
- `game/src/state.js` — garden state, days, shop, save/load
- `game/src/render.js` — canvas drawing and hit-testing
- `game/src/input.js` — keyboard and mouse
- `game/src/sound.js` — synthesized WebAudio effects
- `game/src/shots.js` — the staged screenshot scenes
- `main.ts` — hands `game/` and `screenshots/` to the grader with a dossier
