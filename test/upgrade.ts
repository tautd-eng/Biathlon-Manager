// bun test/upgrade.ts – a game saved before coaches and training existed still loads and plays on; how steep the courses are.
import { readFileSync } from 'fs';
import { parseAthletes, parseLegends } from '../src/biathlon/model';
import { draftOn, newGame, nextSeason, runNext, toDraft } from '../src/biathlon/game';
import { WAVES, aiContracts, fill, openMarket, runWave } from '../src/biathlon/econ';
import { upgrade } from '../src/biathlon/prep';
import { courseOf } from '../src/biathlon/timeline';
const g: any = newGame(parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), 'MON', 5), leg = parseLegends(readFileSync('data/legends.csv', 'utf8'));
for (let i = 0; i < 30; i++) runNext(g); (g as any).staff = []; delete g.plan; for (const a of Object.values(g.athletes) as any[]) { delete a.fit; delete a.fat; delete a.form; } for (const r of g.done) for (const x of r.rows) delete x.d;
const o = upgrade(JSON.parse(JSON.stringify(g))); while (runNext(o)); toDraft(o, leg); draftOn(o, true); aiContracts(o, o.me); openMarket(o); for (let i = 0; i < WAVES; i++) runWave(o, true); fill(o, o.me); nextSeason(o, leg); for (let i = 0; i < 20; i++) runNext(o); console.log('old game goes on: season', o.season, o.phase, 'races', o.done.length);
for (const [p, m] of [['Kontiolahti', 3333], ['Antholz-Anterselva', 2500], ['Pokljuka', 1000]] as const) { const c = courseOf(p, m); let hi = 0, lo = 0, up = 0; for (let u = 0; u < 1; u += 0.002) { const s = c.slope(u); hi = Math.max(hi, s); lo = Math.min(lo, s); if (s > 0.03) up++; } console.log(p, 'steepest', (hi * 100).toFixed(0) + '%', (lo * 100).toFixed(0) + '%', 'climbing', (up / 5).toFixed(0) + '% of the lap'); }
