# TARUNG SURYA — Original Nusantara Kinetic 2P Fighting Game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/rtbrnjn/two-player-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/rtbrnjn/two-player-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Built for [make.fun](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)'s **Make the best two-player fighting game** bounty (`best-two-player-fighting-game-20261129-1200`).

## Features
- **4 Original Fighters**: **KALA** (Solar Striker), **RATU** (Crimson Blade), **BIMA** (Jade Colossus), and **SARI** (Wind Staff) with distinct silhouettes, palettes, and real 60fps frame data (`Startup`, `Active`, `Recovery`, `Reach`, `Damage`).
- **2 Original Atmospheric Stages**: **Pendopo Senja** (Twilight Solar Courtyard) and **Pelataran Candi** (Moonlit Basalt Terrace).
- **Local 2-Player & 1P vs Smart AI**: Best-of-3 rounds, 8-frame input buffer, hitstop freeze frames, screen shake, Guard Shield, Just Parry, Guard Break, Surya Super Meter, and procedural Web Audio SFX.
- **Zero Build Step & Zero External URLs**: Pure static HTML/CSS/ES modules under `game/`.

## Run Locally
```bash
node serve.ts
# Open http://127.0.0.1:8080/ in desktop Chrome
```

## Build Dossier
```bash
MAKEFUN_OUTPUT_DIR=out node main.ts
```
