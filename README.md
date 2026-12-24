# Biathlon Manager

A biathlon manager with NBA logic: sixteen World Cup teams, and the IBU Cup as the place where the next athletes come from.
Real athletes, starting with the 2026–27 season. World Championships (and later the Olympics) are extra competitions by nation.

- `src/biathlon/` – the game: `model.ts` athletes, ratings and age curves, `race.ts` race engine, `calendar.ts` real and planned IBU calendars, `game.ts` squads, seasons, development, juniors and the draft, `teams.ts` team names, squad size and draft rounds, `save.ts` storage, `app.tsx` pages.
- Rules: five women and five men per team, four of each race, the fifth is the reserve and may race the IBU Cup. Draft: three rounds, women and men in one pool, last team first, IBU Cup athletes up to 23.
- `data/legends.csv` – 522 former World Cup biathletes (1986–2026) at their peak. They return as 18–20-year-old "Jr." juniors, with some luck either way.
- `prep/ibu/fetch.mjs` – downloads all individual races since 1985–86 from the IBU data centre. `prep/ibu/ratings.mjs` – turns them into ski, range, prone and standing ability per athlete and season.
- `data/athletes-2027.csv` – the 150 best men and 150 best women now (up to 24 December 2026).
- `test/biathlon.ts` – compares first seasons with the real ones of 2022–2026, then runs many seasons in a row.
- `src/ui`, `src/league`, `src/ai` … – the basketball game this one was copied from (Basketball-Simulator d070740): not built any more, kept as the source for trades, contracts and free agency still to be converted.
- Browser storage is separate from the other games on the same GitHub Pages address (`src/store.ts`); online play is off (`src/online/client.ts`).

```
bun install
bun test/biathlon.ts 100 25
bun build.ts && cp dist/pwa/* docs/   # docs/ is the published site
```
