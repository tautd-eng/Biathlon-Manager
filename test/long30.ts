// bun test/long30.ts [games] [seasons] – does the league stay a league: streaks, trades, talents in the draft, how strong the first and the last are.
import { readFileSync } from 'node:fs';
import { draftOn, live, newGame, nextSeason, runNext, squad, teamTable, toDraft } from '../src/biathlon/game';
import { ageOf, ovr, parseAthletes, parseLegends, returners, lost } from '../src/biathlon/model';
import { WAVES, aiContracts, fill, openMarket, payroll, runWave } from '../src/biathlon/econ';
import { TEAMS } from '../src/biathlon/teams';
const A = parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), LG = returners(parseLegends(readFileSync('data/legends.csv', 'utf8')), parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8'))), S = +(process.argv[3] ?? 20);
for (let n = 0; n < +(process.argv[2] ?? 2); n++) { const g = newGame(A, 'RBL', 40 + n), w: string[] = [], o: string[] = []; let prev: string[] = [], keep = 0;
  for (let s = 0; s < S; s++) { while (runNext(g)); const T = teamTable(g), ids = T.map(t => t.tid); w.push(ids[0]); if (prev.length) keep += ids.slice(0, 6).filter(t => prev.slice(0, 6).includes(t)).length / 6; prev = ids; const tr = g.trades.filter(t => t.s === g.season).length;
    toDraft(g, LG); draftOn(g, true); const d = g.draft!.map(p => g.athletes[p.id!]).filter(Boolean); const cls = `${d.length}: ${d.slice(0, 5).map(a => ovr(a)).join('/')} last ${ovr(d.at(-1)!)}`;
    aiContracts(g, g.me); openMarket(g); for (let i = 0; i < WAVES; i++) runWave(g, true); fill(g, g.me); const pay = TEAMS.reduce((q, t) => q + payroll(g, t.tid), 0) / 24; nextSeason(g, LG);
    o.push(`${g.season - 1} ${ids[0]} pts ${T[0].pts}/${T[5].pts}/${T[11].pts}/${T[23].pts} trades ${tr} draft ${cls} pay ${pay.toFixed(2)} age ${(live(g).filter(a => a.tid).reduce((q, a) => q + ageOf(a, g.season), 0) / 288).toFixed(1)}`); }
  let run = 1, max = 1; for (let i = 1; i < w.length; i++) { run = w[i] === w[i - 1] ? run + 1 : 1; max = Math.max(max, run); }
  console.log(`game ${n}: ${new Set(w).size} champions in ${S}, longest streak ${max}, top six who stay ${(keep / (S - 1)).toFixed(2)}, defended ${w.filter((x, i) => i && x === w[i - 1]).length}`); if (n === 0) console.log(o.join('\n')); }
void squad; void lost;
