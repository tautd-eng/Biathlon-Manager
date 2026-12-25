// bun test/export.ts <out.json> <mode start|later> <games> [seasons] – individual races of the main league in the shape of the real results, for prep/ibu/favourites.py
import { readFileSync, writeFileSync } from 'fs';
import { parseAthletes, parseLegends } from '../src/biathlon/model';
import { draftOn, newGame, nextSeason, runNext, toDraft } from '../src/biathlon/game';
import { WAVES, aiContracts, fill, openMarket, runWave } from '../src/biathlon/econ';
import { DISC } from '../src/biathlon/race';
const [out, mode, games, seasons] = [process.argv[2], process.argv[3] ?? 'start', +(process.argv[4] ?? 10), +(process.argv[5] ?? 1)], all: any[] = [], csv = readFileSync('data/athletes-2027.csv', 'utf8'), leg = parseLegends(readFileSync('data/legends.csv', 'utf8'));
for (let n = 0; n < games; n++) { const g = newGame(parseAthletes(csv), 'MON', 100 + n);
  for (let s = 0; s < seasons; s++) { while (runNext(g)); if (mode === 'start' || s >= 5) for (const r of g.done) if (r.def.lvl !== 'IBU' && r.def.lvl !== 'STAR' && !DISC[r.def.d].rel) all.push({ run: n, s: g.season, d: r.def.d, g: r.def.g, km: DISC[r.def.d].km[r.def.g as 'M' | 'W'], pos: DISC[r.def.d].pos, t: r.def.date + String(r.def.n).padStart(3, '0'), ev: r.def.ev, o: r.def.place, rows: r.rows.map(x => [x.id, x.rank, +x.t.toFixed(1), x.miss, +x.ski.toFixed(1), g.athletes[x.id].last]) });
    if (s < seasons - 1) { toDraft(g, leg); draftOn(g, true); aiContracts(g, g.me); openMarket(g); for (let i = 0; i < WAVES; i++) runWave(g, true); fill(g, g.me); nextSeason(g, leg); } } }
writeFileSync(out, JSON.stringify(all)); console.log(all.length, 'races');
