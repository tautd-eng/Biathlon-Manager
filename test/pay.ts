// bun test/pay.ts [seasons] – what the elite and the middle of the field are paid, and how full the caps are.
import { readFileSync } from 'node:fs';
import { draftOn, live, name, newGame, nextSeason, runNext, squad, toDraft } from '../src/biathlon/game';
import { ageOf, ovr, parseAthletes, parseLegends } from '../src/biathlon/model';
import { WAVES, aiContracts, ask, fill, openMarket, payroll, runWave } from '../src/biathlon/econ';
import { TEAMS } from '../src/biathlon/teams';
const g = newGame(parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), 'RBL', 5), LG = parseLegends(readFileSync('data/legends.csv', 'utf8')), S = +(process.argv[2] ?? 8);
for (let s = 0; s <= S; s++) {
  const q = live(g).filter(a => a.tid && a.c), B: [number, number][] = [[95, 100], [90, 95], [85, 90], [80, 85], [75, 80], [70, 75], [60, 70]], p = TEAMS.map(t => payroll(g, t.tid)).sort((a, b) => a - b), el = TEAMS.map(t => squad(g, t.tid).filter(a => ovr(a) >= 90).length);
  console.log(g.season, B.map(([a, b]) => { const z = q.filter(x => ovr(x) >= a && ovr(x) < b); return `${a}+: ${z.length}× ${(100 * z.reduce((r, x) => r + x.c!.sal, 0) / z.length).toFixed(1)}%`; }).join(' | '), '| caps', p[0].toFixed(2), p[12].toFixed(2), p[23].toFixed(2), '| 90+ in one team', Math.max(...el));
  if (!s) for (const a of q.filter(a => [99, 95, 90, 85, 80, 75, 70].includes(ovr(a))).sort((a, b) => ovr(b) - ovr(a)).filter((a, i, xs) => i === 0 || ovr(xs[i - 1]) !== ovr(a) || i % 5 === 0)) console.log('   ', name(a), ovr(a), ageOf(a, g.season), 'asks', [1, 3].map(n => (100 * ask(g, a, n)).toFixed(1) + '%').join(' / '));
  if (s === S) break; while (runNext(g)); toDraft(g, LG); draftOn(g, true); aiContracts(g, g.me); openMarket(g); for (let i = 0; i < WAVES; i++) runWave(g, true); fill(g, g.me); nextSeason(g, LG); }
