# sprout-seasons

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/jkai7339/sprout-seasons/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/jkai7339/sprout-seasons/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Sprout Seasons — an original gardening game that runs entirely in the browser. You are the gardener of a small plot, watering can always in hand: plant seeds in three beds, keep the soil wet so crops grow overnight, pull weeds and shoo aphids, and sell the harvest to buy more seeds. A year is 20 days across four seasons, and every crop loves one season and hates another — Sunberries race in summer, Amber Carrots love spring, Moonmelons and Star Pumpkins pay best in autumn. Rain waters every bed for free. Reach 800 coins by the end of Day 20 for a bountiful year. Built with plain canvas and WebAudio, no network and no build step — the game is plain static files under game/.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 to play

mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# the hand-in program: copies the game to the output dir and writes its dossier
```

## How to play

- **Click a bed** — plant, water, harvest or weed there with the tool you hold
- **Click a seed card** — choose what to plant (its Owned strip buys one more seed)
- **1-4 choose seeds · W water · H harvest · X weed** — pick up a tool
- **WASD / arrow keys or click the grass** — walk the gardener, can in hand
- **SPACE** — use the tool on the nearest bed
- **N or End Day** — sleep: watered crops grow, soil dries, the season turns
- **P pause · M mute · R restart** (on the year-end screen)

Water carries the day: a crop only grows overnight if its soil is wet, so water before you sleep. Weeds choke growth and aphids nibble it back — pull them with the weed tool. Sell the harvest when the basket is full, and plant what the season rewards.

---

<sub>Entered on [make.fun](https://make.fun/?ref=7d29s74j&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
