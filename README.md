# Biathlon Manager

A biathlon team manager for the browser. It starts as a copy of
[Basketball-Simulator](https://github.com/tautd-eng/Basketball-Simulator) (commit d070740) and is being converted;
until then the game inside is still basketball.

- `src/store.ts` keeps this game's browser storage apart from the other games on the same GitHub Pages address.
- `src/online/client.ts`: online play and accounts are off until this game has its own Supabase project.

## Build

```
bun install
bun build.ts          # dist/biathlon-manager.html and dist/pwa/
cp dist/pwa/* docs/   # docs/ is the published site
```
