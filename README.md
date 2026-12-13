# Stormpier Tournament

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/shincanx/stormpier-tournament/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/shincanx/stormpier-tournament/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A five-round pier fishing tournament in a storm, built for the
[make.fun](https://make.fun/bounty/best-fishing-game-20261213-1200)
"Make the best fishing game" bounty.

You fish against three rival anglers — Mara the Metronome, Jun the Gambler
and Old Petr the Lighthouse — with live standings on screen. Gusts shove
your cast sideways, a quest species builds a combo multiplier, and the
pier crowd roars rare catches into double points.

## How to play

- **Cast** — hold Space or mouse to charge, release to throw. Aim with
  ←/→ or the mouse; the dotted arc shows wind drift. Far STORM LINE water
  holds epic fish, the PILES are safe.
- **Hook** — when a fish bites, strike as the red ring meets the teal
  ring for a PERFECT hook.
- **Reel** — hold to reel, ease off when the fish SURGES or the line
  tension snaps the line.
- **Draft** — between the five 40-second rounds, pick 1 of 3 upgrade
  cards (rod, bait, luck, speed, crowd, line). They stack.
- P pause · M mute · H help.

12 species with their own shapes, markings and fights, synthesized sound
(rain, splashes, thunder, crowd), no dependencies and no network: open
`game/index.html` in a desktop browser and play.

## Layout

- `game/index.html` + `game/src/` — the game (`species.js` data,
  `paint.js` art, `sound.js` synth, `main.js` tournament engine)
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to
  `$MAKEFUN_OUTPUT_DIR` and writes `dossier.json` via
  `vendor/makefun-game.ts`
- `screenshots/` — four real renders of the game running

MIT licensed.
