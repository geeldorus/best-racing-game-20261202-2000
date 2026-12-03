[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/geeldorus/best-racing-game-20261202-2000/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/geeldorus/best-racing-game-20261202-2000/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

# Copper Harbour GP — Twelve Ports Championship

An original pseudo-3D racing game for the [make.fun best racing game bounty](https://make.fun/bounty/best-racing-game-20261202-2000), built as plain static files under `game/` with no network requests, no libraries and no build step. New to make.fun? Start here: https://make.fun/r/wrkfr1gn

Juno Vale races seven named rivals — Mara Quill, Theo Brine, Ines Solace, Kaspar Flint, Odette Marrow, Rurik Vane and Sana Tidewell — around twelve harbour circuits. Every rival carries a readable mood (CRUISING, CHASING, DRAFTING, AGGRESSIVE, DEFENDING, SPUN OUT) over their car and in the standings tower, and the mood drives their pace.

## What's in the game

- **12 tracks** with distinct shapes, palettes and scenery: Lantern Quay, Cranes Row, Palm Breakwater, Foghorn Steps, Copper Market, Rain Spindle, Windmill Ridge, Ember Docks, Cliff Choir, Saffron Causeway, Iron Orchard and Champion's Bell — plus championship, single race, time trial against your saved ghost, and free drive modes.
- **6 cars** told apart by silhouette (hatch, coupe, roadster, muscle, prototype, GT) and **12 parts** across six upgrade lines (engine, gearing, aero, brakes, nitro, armour), plus three tyre compounds that trade grip against wear and wet weather.
- **Interlocking systems**: drafting rivals charges nitro, damage caps top speed, worn tyres lose grip, rain punishes slicks, fog shortens sight, night brings headlights, and a hard shunt can spin a rival out. Nitro cans and wrench pickups sit on the racing line.
- **Progression**: championship points unlock later ports, credits buy cars and parts, and every track keeps a best time and a gold/silver/bronze medal target. Twelve feats, a results podium and a persistent championship table round it out.
- Code-drawn art and WebAudio-synthesised engine, countdown, scrape, nitro and crowd sounds. Progress saves locally in the browser.

## Controls

- Drive: `WASD` or arrow keys · `SHIFT` nitro · `SPACE` handbrake drift
- `P` pause · `R` restart · `Q` quit from pause · `M` mute
- Menus work with mouse clicks or arrow keys + `Enter`

Brake before sharp corners — the yellow boards warn you — and draft a rival to charge your nitro before the gantry.

## Run it

Serve `game/` with any static server, or from this repository:

```sh
node serve.ts
# open http://localhost:8080
```

Hand in the entry the way the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed; see `LICENSE`.
