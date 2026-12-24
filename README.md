# Biathlon Manager

A biathlon manager with NBA logic: sixteen World Cup teams, and the IBU Cup as the place where the next athletes come from.
Real athletes, starting with the 2026–27 season. World Championships (and later the Olympics) are extra competitions by nation.

- `src/biathlon/` – the game: `model.ts` athletes and ratings, `race.ts` race engine, `season.ts` calendar, points and entries, `teams.ts` team names and colours, `app.tsx` pages.
- `prep/ibu/fetch.mjs` – downloads all individual races since 1985–86 from the IBU data centre. `prep/ibu/ratings.mjs` – turns them into ski, range, prone and standing ability per athlete and season.
- `data/athletes-2027.csv` – the 150 best men and 150 best women now (up to 24 December 2026).
- `test/biathlon.ts` – simulates seasons and prints the numbers to compare with real ones.
- `src/ui`, `src/league`, `src/ai` … – the basketball game this one was copied from (Basketball-Simulator d070740): not built any more, kept as the source for the draft, trades, contracts, development and history still to be converted.
- Browser storage is separate from the other games on the same GitHub Pages address (`src/store.ts`); online play is off (`src/online/client.ts`).

```
bun install
bun test/biathlon.ts 200
bun build.ts && cp dist/pwa/* docs/   # docs/ is the published site
```
