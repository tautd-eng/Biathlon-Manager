# Biathlon Manager

A biathlon manager with NBA logic: 24 World Cup teams, and the IBU Cup as the place where the next athletes come from.
Real athletes, starting with the 2026–27 season. World Championships (and later the Olympics) are extra competitions between the same teams.

- `src/biathlon/` – the game: `model.ts` athletes, ratings and age curves, `race.ts` race engine, `calendar.ts` real and planned IBU calendars, `game.ts` squads, seasons, development, juniors and the draft, `econ.ts` salary cap, contracts, summer market and trades, `art.tsx` faces, emblems, flags, `timeline.ts` + `scene.ts` + `watch.tsx` the live broadcast (clock and checkpoints, canvas picture, controls), `staff.ts` + `training.tsx` coaches and training plans, `teams.ts` team names, squad size and draft rounds, `save.ts` storage, `app.tsx` pages.
- Rules: six women and six men per team, four of each race, two are reserves: they race the IBU Cup, the best is called up at once when a team-mate is ill or injured, and can be swapped between any two races. Relays are always between teams. A new game starts with ready squads or a fantasy draft. Draft: three rounds, women and men in one pool, last team first, IBU Cup athletes up to 23.
- `data/legends.csv` – 522 former World Cup biathletes (1986–2026) at their peak. They return as 18–20-year-old "Jr." juniors, with some luck either way.
- `prep/ibu/fetch.mjs` – downloads all individual races since 1985–86 from the IBU data centre. `prep/ibu/ratings.mjs` – turns them into ski, range, prone and standing ability per athlete and season.
- `data/athletes-2027.csv` – about 245 men and 240 women active now (up to 24 December 2026).
- `test/live.ts` checks that the live clock ends in the official result, `test/trades.ts` that computer teams cannot be fleeced.
- `test/biathlon.ts` – compares first seasons with the real ones of 2022–2026, then runs many seasons in a row.
- `src/ui`, `src/league`, `src/ai` … – the basketball game this one was copied from (Basketball-Simulator d070740): not built any more, kept for reference.
- Browser storage is separate from the other games on the same GitHub Pages address (`src/store.ts`); online play is off (`src/online/client.ts`).

```
bun install
bun test/biathlon.ts 100 25
bun build.ts && cp dist/pwa/* docs/   # docs/ is the published site
```

How often favourites win is checked against real World Cup races: `bun test/export.ts sim.json start 24 1`, then `python3 -I prep/ibu/favourites.py real.json sim.json`.
