// bun test/long.ts [seasons] – does the league stay alive over decades?
import { readFileSync } from 'fs';
import { ageOf, ovr, parseAthletes, parseLegends } from '../src/biathlon/model';
import { draftOn, live, newGame, nextSeason, runNext, squad, teamTable, toDraft, totals } from '../src/biathlon/game';
import { WAVES, aiContracts, fill, openMarket, payroll, runWave } from '../src/biathlon/econ';
import { TEAMS } from '../src/biathlon/teams';
const N = +(process.argv[2] ?? 25), g = newGame(parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), 'MON', 11), leg = parseLegends(readFileSync('data/legends.csv', 'utf8')), champ: Record<string, number> = {}, top: Record<string, number> = {};
const q = (x: number[], p: number) => [...x].sort((a, b) => a - b)[Math.floor(p * (x.length - 1))], m = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
for (let s = 0; s < N; s++) { const t0 = performance.now(); while (runNext(g)); const T = teamTable(g), wc = live(g).filter(a => a.tid), races = g.done.filter(r => r.def.lvl === 'WC' && r.rows[0].miss.length && !(r.rows[0] as any).legs); champ[T[0].tid] = (champ[T[0].tid] ?? 0) + 1; for (const x of ['W', 'M'] as const) { const w = totals(g, 'WC', x)[0].id; top[w] = (top[w] ?? 0) + 1; }
  const winners = new Set(races.map(r => r.rows[0].id)).size, miss = m(races.flatMap(r => r.rows.map(x => x.miss.reduce((a, b) => a + b, 0) / (x.miss.length * 5)))), gap = m(races.map(r => (r.rows[Math.min(29, r.rows.length - 1)].t / r.rows[0].t - 1) * 100)), ms1 = performance.now() - t0;
  if (s < 3 || s % 3 === 0 || s === N - 1) console.log(g.season, 'ovr W/M', ['W', 'M'].map(x => { const o = wc.filter(a => a.g === x).map(ovr); return [q(o, 1), q(o, 0.9), q(o, 0.5), q(o, 0.1)].join('-'); }).join('  '), '| age', m(wc.map(a => ageOf(a, g.season))).toFixed(1), '| winners', winners, 'of', races.length, '| missed', (miss * 100).toFixed(1) + '%', '| 30th', gap.toFixed(1) + '%', '| points 1st/12th/24th', T[0].pts, T[11].pts, T[23].pts, '| payroll', m(TEAMS.map(t => payroll(g, t.tid))).toFixed(2), '| athletes', live(g).length, 'of', Object.keys(g.athletes).length, '| size', (JSON.stringify(g).length / 1e6).toFixed(2), 'MB', ms1.toFixed(0) + ' ms');
  toDraft(g, leg); draftOn(g, true); aiContracts(g, g.me); openMarket(g); for (let i = 0; i < WAVES; i++) runWave(g, true); fill(g, g.me); nextSeason(g, leg); }
console.log('team titles', JSON.stringify(champ)); console.log('overall titles', Object.entries(top).sort((a, b) => b[1] - a[1]).map(([id, n]) => `${g.athletes[id].first} ${g.athletes[id].last} ${n}`).join(', ')); void squad;
