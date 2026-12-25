// bun test/star.ts – the World Team Challenge: who comes, times, gaps, that it changes nothing in the standings, and that the live view agrees with the result.
import { readFileSync } from 'fs';
import { parseAthletes, parseLegends } from '../src/biathlon/model';
import { cal, draftOn, name, newGame, nextSeason, runNext, teamTable, toDraft, totals } from '../src/biathlon/game';
import { WAVES, aiContracts, fill, openMarket, runWave } from '../src/biathlon/econ';
import { invited, races, votes } from '../src/biathlon/star';
import { liveOf } from '../src/biathlon/timeline';
import { fmt } from '../src/biathlon/race';
const g = newGame(parseAthletes(readFileSync('data/athletes-2027.csv', 'utf8')), 'MON', 5), leg = parseLegends(readFileSync('data/legends.csv', 'utf8')); let wrong = 0, wins: Record<string, number> = {};
for (let s = 0; s < 8; s++) {
  const k = cal(g).findIndex(d => d.lvl === 'STAR'); while (g.next < k) runNext(g);
  if (!s) { const V = votes(g); console.log('votes', V.W.slice(0, 4).map(v => `${name(v.a)} ${v.v}`).join(', '), '|', V.M.slice(0, 4).map(v => `${name(v.a)} ${v.v}`).join(', ')); console.log(invited(g).map(p => `${p.tid} ${p.w.last}/${p.m.last}`).join(', ')); }
  const before = JSON.stringify([teamTable(g), totals(g, 'WC', 'M'), g.out]), a = runNext(g)!, b = runNext(g)!; if (before !== JSON.stringify([teamTable(g), totals(g, 'WC', 'M'), g.out])) console.log('STANDINGS CHANGED');
  for (const r of [a, b]) { const L = liveOf(r, g), o = [...L.racers].sort((p, q) => p.cp.at(-1)! - q.cp.at(-1)!); if (o.some((q, i) => q.x !== r.rows[i])) wrong++; }
  const f = g.fest!.at(-1)!; wins[f.tid] = (wins[f.tid] ?? 0) + 1; console.log(g.season, a.def.date, a.rows.length, 'mass start', fmt(a.rows[0].t), '+' + (a.rows[9].t - a.rows[0].t).toFixed(0), 'pursuit', fmt(b.rows[0].t), '+' + (b.rows[9].t - b.rows[0].t).toFixed(0), 'loops', b.rows.map(r => r.miss.reduce((x, y) => x + y)).join(' '), f.ids.map(i => name(g.athletes[i])).join('/'), '| shoot-out', g.shoot!.f.map(t => `${g.athletes[t.id].last} ${t.t} ${t.hit.map(h => (h ? '●' : '○')).join('')}`).join(', '));
  while (runNext(g)); toDraft(g, leg); draftOn(g, true); aiContracts(g, g.me); openMarket(g); for (let i = 0; i < WAVES; i++) runWave(g, true); fill(g, g.me); nextSeason(g, leg);
}
console.log('live wrong', wrong, 'winners', JSON.stringify(wins), 'most often there', Object.values(g.athletes).filter(a => a.stars).sort((a, b) => b.stars!.length - a.stars!.length).slice(0, 4).map(a => `${name(a)} ${a.stars!.length}`).join(', '));
