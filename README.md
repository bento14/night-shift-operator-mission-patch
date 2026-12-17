# Night Shift Operator — Retro-Futuristic Mission Patch

[![make.fun · u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e](https://make.fun/badge/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e.svg)](https://make.fun/bounty/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e?utm_source=github&utm_medium=readme&utm_campaign=u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e)
[![rank](https://make.fun/badge/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e/bento14/night-shift-operator-mission-patch/rank.svg)](https://make.fun/bounty/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e)
[![reward](https://make.fun/badge/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e/bento14/night-shift-operator-mission-patch/reward.svg)](https://make.fun/bounty/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e?utm_source=github&utm_medium=readme&utm_campaign=u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node](https://img.shields.io/badge/Node-22%2B-green.svg)](main.ts)
[![Output](https://img.shields.io/badge/output-1024x1024%20PNG-orange.svg)](main.ts)
[![Dependencies](https://img.shields.io/badge/dependencies-none-blue.svg)](main.ts)

A single iconic mission patch for an autonomous night-shift AI operator:
a robot-owl with huge teal visor eyes, a cream headset and mic boom,
silhouetted against a striped amber moon-disc and ringed by a teal orbit.
Six colours, bold shapes only, hand-set arc lettering — built to read at
sleeve-patch size.

## Run

```sh
node main.ts            # writes /output/entry.png (1024x1024)
node main.ts out.png    # or pass an explicit output path
```

Pure Node stdlib: a hand-rolled 2x-supersampled rasteriser plus a PNG
encoder. No dependencies, no assets, no network.
